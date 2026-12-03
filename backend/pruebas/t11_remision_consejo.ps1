. "$PSScriptRoot\comun.ps1"

$Global:CarpetaBackend = (Resolve-Path "$PSScriptRoot\..").Path
$Global:CarpetaAnexos = Join-Path $Global:CarpetaBackend "uploads\anexos"
$Global:PendienteOrden = "PENDIENTE AL ORDEN DEL D$([char]0x00CD)A"
$Global:Perfiles["Secretaria"] = @{
    TipoUsuario = "SECRETARIA"
    Rol         = @{ uuidRol = "e7051231-8c01-4fb9-a301-9d5760663f40"; nombre = "Secretaria Decanatura FIET"; descripcion = "Secretaria de la Decanatura de la FIET"; estado = $true }
    Tipo        = @{ uuidTipoUsuario = "9b25c043-9ade-40a1-9a76-4b8346525e83"; nombre = "Empleado FIET - Secretaria Decanatura FIET" }
}

function Ejecutar-Sql {
    param([string]$Sql)
    Push-Location $Global:CarpetaBackend
    try {
        $salida = & docker compose exec -T cfiet_database mysql -u root -pmysql --default-character-set=utf8mb4 cfiet -N -B -e $Sql 2>$null
    } finally {
        Pop-Location
    }
    return $salida
}

function Lista-Sql {
    param([string[]]$Valores)
    return (@($Valores | Where-Object { $_ } | ForEach-Object { "'$_'" }) -join ",")
}

function Nuevo-Pdf {
    param([string]$Texto)
    $ruta = Join-Path ([System.IO.Path]::GetTempPath()) ("t11_" + (Nuevo-Sufijo) + ".pdf")
    $contenido = "%PDF-1.4`n1 0 obj << /Type /Catalog >> endobj`n% $Texto`n%%EOF`n"
    [System.IO.File]::WriteAllBytes($ruta, [System.Text.Encoding]::ASCII.GetBytes($contenido))
    return $ruta
}

function Ejecutar-Curl {
    param([string[]]$Argumentos, [string]$Ruta, [string]$Token)
    $salida = [System.IO.Path]::GetTempFileName()
    $todos = @("-s", "-o", $salida, "-w", "%{http_code}", "-X", "POST") + $Argumentos
    if ($Token) { $todos += @("-H", "Authorization: Bearer $Token") }
    $todos += ($Global:BaseUrl + $Ruta)
    $codigo = & curl.exe @todos
    $cuerpo = [System.IO.File]::ReadAllText($salida, [System.Text.Encoding]::UTF8)
    Remove-Item $salida -Force
    return [pscustomobject]@{ Status = [int]$codigo; Body = $cuerpo }
}

function Descargar {
    param([string]$Ruta, [string]$Token, [string]$Destino)
    $argumentos = @("-s", "-o", $Destino, "-w", "%{http_code}", "-X", "GET", "-H", "Authorization: Bearer $Token", ($Global:BaseUrl + $Ruta))
    return [int](& curl.exe @argumentos)
}

function Codigo-Error {
    param($Respuesta)
    try { return [string]((Leer-Json $Respuesta).codigoError) } catch { return "" }
}

function Etapa-De {
    param([string]$Solicitud)
    return Ejecutar-Sql "select e.codigo from SOLICITUD_ACADEMICA s join ETAPA_SOLICITUD_ACADEMICA e on e.uuidEtapa = s.Etapa_uuid where s.uuidSolicitudAcademica = '$Solicitud'"
}

function Cuerpo-Tipo {
    param([string]$Nombre, [string]$Encargado, $Proceso)
    $cuerpo = @{
        nombre            = $Nombre
        descripcion       = "Tipo de prueba de la remision al Consejo"
        seccion           = "asuntos pregrado"
        perfilSolicitante = "Estudiante"
        anexos            = @(@{ nombre = "Formato de la solicitud"; descripcion = "FOR-84"; formato = "pdf"; obligatoriedad = $true })
        uuidFuncionario   = $Encargado
    }
    if ($null -ne $Proceso) { $cuerpo.procesoAcademicoUuid = $Proceso }
    return $cuerpo
}

function Nuevo-EstudianteConsejo {
    param([string]$Token, [string]$Programa, [string]$Sufijo, [string]$Letra, [string]$Digito)
    $asignatura = Crear-AsignaturaPrueba -Token $Token -UuidPrograma $Programa -Nombre "Materia T11 $Letra $Sufijo"
    $username = "rc$Letra$Sufijo"
    $cuerpo = @{
        nombres = "Remitida $Letra"; apellidos = "Consejo $Sufijo"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "$Digito$Sufijo"
        telefono = "+573000000000"; correoElectronico = "$username@unicauca.edu.co"; username = $username; password = "Clave12345"
        codigoEstudiantil = "$($Letra.ToUpper())$Sufijo"; uuidProgramaAcademico = $Programa; semestre = "5"
        asignaturas = @(@{ codigoAsignatura = $asignatura.codigoAsignatura; grupo = "A" })
    }
    $r = Invoke-Api -Metodo POST -Ruta "estudiantes" -Token $Token -Cuerpo $cuerpo
    if ($r.Status -ne 200) { throw "No se pudo crear el estudiante $Letra ($($r.Status)): $($r.Body)" }
    return [pscustomobject]@{
        Uuid     = (Leer-Json $r).uuidUsuario
        Username = $username
        Codigo   = $asignatura.codigoAsignatura
        Token    = Iniciar-Sesion -Usuario $username -Clave "Clave12345"
    }
}

function Radicar-Cancelacion {
    param($Estudiante, [string]$Sufijo)
    $matriculada = Ejecutar-Sql "select m.uuidAsignaturaMatriculada from ASIGNATURA_MATRICULADA m where m.Estudiante_uuid = '$($Estudiante.Uuid)'"
    $r = Ejecutar-Curl -Argumentos @("-F", "motivo=Motivo de prueba para el Consejo", "-F", "asignaturas=$matriculada") -Ruta "cancelaciones-asignatura" -Token $Estudiante.Token
    $sol = if ($r.Status -eq 200) { (Leer-Json $r).uuidSolicitudAcademica } else { $null }
    $formato = Join-Path ([System.IO.Path]::GetTempPath()) ("t11_formato_" + $Estudiante.Username + ".pdf")
    $codigo = if ($sol) { Descargar -Ruta "solicitudes-academicas/$sol/formato" -Token $Estudiante.Token -Destino $formato } else { 0 }
    $radicar = if ($sol) { (Ejecutar-Curl -Argumentos @("-F", "archivo=@$formato;type=application/pdf") -Ruta "solicitudes-academicas/$sol/estudiante/radicar" -Token $Estudiante.Token).Status } else { 0 }
    $fila = if ($sol) { Ejecutar-Sql "select uuidAsignaturaSolicitud from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$sol'" } else { $null }
    return [pscustomobject]@{ Sol = $sol; Formato = $formato; Fila = $fila; Listo = ($r.Status -eq 200) -and ($codigo -eq 200) -and ($radicar -eq 200) }
}

function Remision-De {
    param([string]$Fila, [string]$Situacion)
    return @{ observacion = "Caso especial para el Consejo"; evaluaciones = @(@{ asignaturaSolicitudUuid = $Fila; numeroFaltas = "2"; nota = "3.5"; situacionMatriculaUuid = $Situacion }) }
}

function Probar-RutaConsejo {
    param([string]$Sol, [string]$Fila)
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$Sol/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $Fila $sitPrimera)
    $remisiones = Ejecutar-Sql "select count(*) from REMISION_CONSEJO where SolicitudAcademica_uuid = '$Sol'"
    Escribir-Resultado "P91: con todas en Cursada por primera vez no se remite al Consejo: codigo 4 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $Sol), remisiones $remisiones)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*solo se puede remitir al Decano*") -and ((Etapa-De $Sol) -eq "RADICADA") -and ($remisiones -eq "0"))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$Sol/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $Fila "")
    Escribir-Resultado "P91: sin situacion en la matricula no se remite al Consejo: codigo 4 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $Sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*situaci*n en la matr*cula*") -and ((Etapa-De $Sol) -eq "RADICADA"))
}

function Subir-Firmados {
    param([string]$Sol, [string]$Token)
    $pdf = Nuevo-Pdf "resolucion firmada por el Decano $Sol"; $script:archivos += $pdf
    $formatoDecano = Nuevo-Pdf "formato firmado por el Decano $Sol"; $script:archivos += $formatoDecano
    $script:ultimaResolucion = $pdf
    $tipo = Ejecutar-Sql "select t.uuidTipoAnexoAcademico from TIPO_ANEXO_ACADEMICO t join SOLICITUD_ACADEMICA s on s.TipoSolicitudAcademica_uuid = t.TipoSolicitudAcademica_uuid where s.uuidSolicitudAcademica = '$Sol' and t.nombre = 'Formato firmado por el Decano'"
    $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$pdf;type=application/pdf") -Ruta "solicitudes-academicas/$Sol/resolucion" -Token $Token
    $r2 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$formatoDecano;type=application/pdf", "-F", "tipoAnexo=$tipo") -Ruta "solicitudes-academicas/$Sol/anexos" -Token $Token
    return [pscustomobject]@{ Resolucion = $r1.Status; Formato = $r2.Status }
}

function Ajustes-Aprobadas {
    param([string]$Sol)
    $matricula = Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where ambito = 'MATRICULA' order by codigo limit 1"
    $cancelar = Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where ambito = 'CANCELACION' order by codigo limit 1"
    $filas = @(Ejecutar-Sql "select uuidAsignaturaSolicitud from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$Sol' and aprobadaPorDecano = 1" | Where-Object { $_ })
    return ,@($filas | ForEach-Object { @{ asignaturaSolicitudUuid = $_; situacionMatriculaUuid = $matricula; situacionCancelarUuid = $cancelar; situacionNuevaMatriculaUuid = $matricula } })
}

function Remitir-Secretaria {
    param([string]$Sol, [string]$Token, [string]$Observacion, [switch]$SinFirmados, [switch]$SinAjustes)
    if (-not $SinFirmados) { Subir-Firmados $Sol $Token | Out-Null }
    $cuerpo = @{}
    if (-not $SinAjustes) { $cuerpo.ajustes = $(Ajustes-Aprobadas $Sol) }
    if ($Observacion) { $cuerpo.observacion = $Observacion }
    return Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$Sol/funcionario/remitir-secretaria" -Token $Token -Cuerpo $cuerpo
}

function Espejo-De {
    param([string]$Sol)
    return Ejecutar-Sql "select Solicitud_uuid from REMISION_CONSEJO where SolicitudAcademica_uuid = '$Sol'"
}

function Encargados-De {
    param([string]$Sol)
    return Ejecutar-Sql "select concat(coalesce(s.uuidUsuario, 'nulo'), '|', coalesce(r.EncargadoAcademico_uuid, 'nulo')) from REMISION_CONSEJO r join solicitudes s on s.uuidSolicitud = r.Solicitud_uuid where r.SolicitudAcademica_uuid = '$Sol'"
}

function Agregar-AOrden {
    param([string]$Espejo, [string]$Orden)
    Ejecutar-Sql "update solicitudes set uuidOrdenDelDia = '$Orden', estado = 'AGREGADO EN EL ORDEN DEL D$([char]0x00CD)A' where uuidSolicitud = '$Espejo'" | Out-Null
}

function Respuesta-Final {
    param([string]$Fila, [string]$Situacion, [string]$SituacionCancelar)
    $ahora = [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, "SA Pacific Standard Time")
    return @{
        mensaje = "Acerquese a la Decanatura T11"; enviarMensaje = $true
        programacion = @{ fechaProgramada = $ahora.AddHours(2).ToString("yyyy-MM-ddTHH:mm:ss"); numeroResolucion = "T11-2"; anioResolucion = $ahora.Year; decision = "aprueba la" }
    }
}

function Bandeja-Secretaria {
    param([string]$Token)
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/secretaria" -Token $Token
    if ($r.Status -ne 200) { return }
    (Leer-Json $r) | ForEach-Object { $_ }
}

function Bandeja-De {
    param([string]$Token)
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/funcionario" -Token $Token
    if ($r.Status -ne 200) { return }
    (Leer-Json $r) | ForEach-Object { $_ }
}

$tokenRoot = Iniciar-Sesion -Usuario "rootfiet" -Clave "rootfiet1234"
$inicio = Consultar-Base "select now()"
$tipoCa = Ejecutar-Sql "select uuidTipoSolicitudAcademica from TIPO_SOLICITUD_ACADEMICA where nombre like 'Cancelaci%n de Asignatura'"
$tipoCm = Ejecutar-Sql "select uuidTipoSolicitudAcademica from TIPO_SOLICITUD_ACADEMICA where nombre like 'Cancelaci%n de Matr%cula'"
$situaciones = @(Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where ambito = 'MATRICULA' order by codigo")
$sitPrimera = Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where codigo = 'R1' and ambito = 'MATRICULA'"
$sitConsejo = Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where codigo = 'R2' and ambito = 'MATRICULA'"
$sitCuarta = Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where codigo = 'R4'"
$responsableCa = Ejecutar-Sql "select coalesce(FuncionarioAcademico_uuid, '') from TIPO_SOLICITUD_ACADEMICA where uuidTipoSolicitudAcademica = '$tipoCa'"
$enlacesPrevios = [int](Ejecutar-Sql "select count(*) from TIPO_SOLICITUD_CONSEJO")
$etapaConsejo = Ejecutar-Sql "select count(*) from ETAPA_SOLICITUD_ACADEMICA where codigo = 'EN_REVISION_CONSEJO'"
if (-not $tipoCa -or -not $tipoCm -or $situaciones.Count -lt 1 -or $etapaConsejo -ne "1" -or -not $sitPrimera -or -not $sitConsejo) { Write-Host "FAIL faltan los catalogos sembrados o la migracion de la remision al Consejo"; exit 1 }
$habiaAnexos = Test-Path $Global:CarpetaAnexos
$Global:CarpetaRespuestas = Join-Path $Global:CarpetaBackend "uploads\respuestas"
$habiaRespuestas = Test-Path $Global:CarpetaRespuestas
$orden = $null
$uuidRespuesta = $null
$sufijo = Nuevo-Sufijo

$usernames = @()
$codigos = @()
$archivos = @()
$tiposCreados = @()
$solicitudes = @()
$respuestasCreadas = @()

try {
    $programa = Programa-PorSigla -Token $tokenRoot -Sigla "PIS"
    $asignatura = Crear-AsignaturaPrueba -Token $tokenRoot -UuidPrograma $programa.uuidProgramaAcademico -Nombre "Materia T11 $sufijo"
    $codigos += $asignatura.codigoAsignatura

    $cuerpoEstudiante = @{
        nombres = "Remitida"; apellidos = "Consejo $sufijo"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "5$sufijo"
        telefono = "+573000000000"; correoElectronico = "rce$sufijo@unicauca.edu.co"; username = "rce$sufijo"; password = "Clave12345"
        codigoEstudiantil = "C$sufijo"; uuidProgramaAcademico = $programa.uuidProgramaAcademico; semestre = "5"
        asignaturas = @(@{ codigoAsignatura = $asignatura.codigoAsignatura; grupo = "A" })
    }
    $usernames += "rce$sufijo"
    $r = Invoke-Api -Metodo POST -Ruta "estudiantes" -Token $tokenRoot -Cuerpo $cuerpoEstudiante
    if ($r.Status -ne 200) { throw "No se pudo crear el estudiante ($($r.Status)): $($r.Body)" }
    $estudiante = (Leer-Json $r).uuidUsuario
    $tokenEstudiante = Iniciar-Sesion -Usuario "rce$sufijo" -Clave "Clave12345"

    $cuerpoAcademico = @{
        nombres = "Encargada"; apellidos = "Consejo $sufijo"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "4$sufijo"
        telefono = "+573000000000"; correoElectronico = "eca$sufijo@unicauca.edu.co"; username = "eca$sufijo"; password = "Clave12345"; cargo = "DepT11 $sufijo"
    }
    $usernames += "eca$sufijo"
    $r = Invoke-Api -Metodo POST -Ruta "funcionarios-academicos" -Token $tokenRoot -Cuerpo $cuerpoAcademico
    if ($r.Status -ne 200) { throw "No se pudo crear el funcionario academico ($($r.Status)): $($r.Body)" }
    $academico = (Leer-Json $r).uuidUsuario
    $tokenAcademico = Iniciar-Sesion -Usuario "eca$sufijo" -Clave "Clave12345"

    $funcionarioJulian = Crear-UsuarioPrueba -Perfil "Funcionario" -TokenAdmin $tokenRoot -Prefijo "fjt11"
    $usernames += $funcionarioJulian.Username
    $decano = Crear-UsuarioPrueba -Perfil "Decano" -TokenAdmin $tokenRoot -Prefijo "dect11"
    $usernames += $decano.Username
    $secretaria = Crear-UsuarioPrueba -Perfil "Secretaria" -TokenAdmin $tokenRoot -Prefijo "sdt11"
    $usernames += $secretaria.Username
    $secretaria2 = Crear-UsuarioPrueba -Perfil "Secretaria" -TokenAdmin $tokenRoot -Prefijo "sdu11"
    $usernames += $secretaria2.Username

    $r = Invoke-Api -Metodo PUT -Ruta "catalogos-academicos/tipos-solicitud/$tipoCa/funcionario" -Token $tokenRoot -Cuerpo @{ funcionarioUuid = $academico }
    if ($r.Status -ne 200) { throw "No se pudo asignar Cancelacion de Asignatura ($($r.Status)): $($r.Body)" }

    $soporte = Nuevo-Pdf "soporte del motivo"; $archivos += $soporte
    $r = Ejecutar-Curl -Argumentos @("-F", "motivo=Motivo de prueba para el Consejo", "-F", "asignaturas=$((Ejecutar-Sql "select m.uuidAsignaturaMatriculada from ASIGNATURA_MATRICULADA m where m.Estudiante_uuid = '$estudiante'"))", "-F", "soporte=@$soporte;type=application/pdf") -Ruta "cancelaciones-asignatura" -Token $tokenEstudiante
    $radicada = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    $sol = $radicada.uuidSolicitudAcademica
    $solicitudes += $sol
    Escribir-Resultado "el estudiante genera la solicitud (obtuvo $($r.Status))" (($r.Status -eq 200) -and $sol)
    $formato = Join-Path ([System.IO.Path]::GetTempPath()) ("t11_formato_" + $sufijo + ".pdf"); $archivos += $formato
    $codigo = Descargar -Ruta "solicitudes-academicas/$sol/formato" -Token $tokenEstudiante -Destino $formato
    $r = Ejecutar-Curl -Argumentos @("-F", "archivo=@$formato;type=application/pdf") -Ruta "solicitudes-academicas/$sol/estudiante/radicar" -Token $tokenEstudiante
    Escribir-Resultado "el estudiante sube el formato firmado y la solicitud queda RADICADA (formato $codigo, radicar $($r.Status), etapa $(Etapa-De $sol))" (($codigo -eq 200) -and ($r.Status -eq 200) -and ((Etapa-De $sol) -eq "RADICADA"))

    $fila = Ejecutar-Sql "select uuidAsignaturaSolicitud from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$sol'"
    $remision = Remision-De $fila $sitConsejo

    $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/situaciones" -Token $tokenAcademico
    $cuarta = @((Leer-Json $r) | Where-Object { $_.codigo -eq "R4" })
    Escribir-Resultado "P94: R4 queda retirada, sin lista (obtuvo $($r.Status), $($cuarta.Count) fila, ambito $($cuarta.ambito))" (($r.Status -eq 200) -and (@($cuarta | Where-Object { $_.ambito }).Count -eq 0) -and $sitCuarta)
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir" -Token $tokenAcademico -Cuerpo (Remision-De $fila $sitConsejo)
    Escribir-Resultado "P91: con una en segunda vez no se remite al Decano: codigo 4 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*solo se puede remitir al Consejo*") -and ((Etapa-De $sol) -eq "RADICADA"))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir" -Token $tokenAcademico -Cuerpo (Remision-De $fila $sitCuarta)
    Escribir-Resultado "P94: con R4 retirada no se remite: codigo 6 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "6") -and ((Etapa-De $sol) -eq "RADICADA"))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir" -Token $tokenAcademico -Cuerpo (Remision-De $fila "")
    Escribir-Resultado "P91: sin situacion en la matricula no se remite al Decano: codigo 4 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*situaci*n en la matr*cula*") -and ((Etapa-De $sol) -eq "RADICADA"))
    if ($enlacesPrevios -gt 0) { Probar-RutaConsejo $sol $fila }

    if ($enlacesPrevios -eq 0) {
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo $remision
        $espejos = Ejecutar-Sql "select count(*) from REMISION_CONSEJO where SolicitudAcademica_uuid = '$sol'"
        Escribir-Resultado "sin tipo enlazado no se remite al Consejo: codigo 4 y sigue RADICADA (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol), remisiones $espejos)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $sol) -eq "RADICADA") -and ($espejos -eq "0"))
    } else {
        Write-Host "Aviso: la base ya tiene un tipo enlazado al Consejo; no se prueba la remision sin enlace"
    }

    $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/encargados" -Token $tokenRoot
    $sinProceso = @((Leer-Json $r) | ForEach-Object { $_.uuidUsuario })
    Escribir-Resultado "sin proceso los candidatos son los Funcionarios de Julian (obtuvo $($r.Status), funcionario $($sinProceso -contains $funcionarioJulian.Uuid), academico $($sinProceso -contains $academico))" (($r.Status -eq 200) -and ($sinProceso -contains $funcionarioJulian.Uuid) -and ($sinProceso -notcontains $academico))
    $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/encargados?procesoAcademico=$tipoCa" -Token $decano.Token
    $conProceso = @(Leer-Json $r)
    $filaAcademico = @($conProceso | Where-Object { $_.uuidUsuario -eq $academico })
    Escribir-Resultado "con Cancelacion de Asignatura se suman los Funcionarios Academicos (obtuvo $($r.Status), tipo $($filaAcademico.tipo))" (($r.Status -eq 200) -and (@($conProceso | Where-Object { $_.uuidUsuario -eq $funcionarioJulian.Uuid }).Count -eq 1) -and ($filaAcademico.Count -eq 1) -and ($filaAcademico[0].tipo -eq "FUNCIONARIO_ACADEMICO"))
    $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/encargados?procesoAcademico=$tipoCm" -Token $tokenRoot
    Escribir-Resultado "otro proceso no tiene candidatos del Consejo: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4"))
    $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/encargados" -Token $tokenAcademico
    Escribir-Resultado "el Funcionario Academico no lista candidatos (403, obtuvo $($r.Status))" ($r.Status -eq 403)

    $nombreTipo = "Cancelacion de asignatura T11 $sufijo"
    $r = Invoke-Api -Metodo POST -Ruta "tipos/solicitudes" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo "$nombreTipo otro" $academico $null)
    $sinEnlace = [int](Ejecutar-Sql "select count(*) from tiposSolicitudes where nombre = '$nombreTipo otro'")
    Escribir-Resultado "un Funcionario Academico sin proceso no puede ser encargado y no se crea el tipo (obtuvo $($r.Status), tipos $sinEnlace)" (($r.Status -ne 200) -and ($sinEnlace -eq 0))
    $r = Invoke-Api -Metodo POST -Ruta "tipos/solicitudes" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo "$nombreTipo matricula" $academico $tipoCm)
    $conMatricula = [int](Ejecutar-Sql "select count(*) from tiposSolicitudes where nombre = '$nombreTipo matricula'")
    Escribir-Resultado "Cancelacion de Matricula no se puede enlazar: codigo 4 y no se crea el tipo (obtuvo $($r.Status) codigo $(Codigo-Error $r), tipos $conMatricula)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ($conMatricula -eq 0))

    if ($enlacesPrevios -eq 0) {
        $r = Invoke-Api -Metodo POST -Ruta "tipos/solicitudes" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo $nombreTipo $academico $tipoCa)
        $tipo = if ($r.Status -eq 200) { (Leer-Json $r).uuidTipoSolicitud } else { $null }
        if ($tipo) { $tiposCreados += $tipo }
        $enlace = Ejecutar-Sql "select concat(TipoSolicitudAcademica_uuid, '|', coalesce(EncargadoAcademico_uuid, '')) from TIPO_SOLICITUD_CONSEJO where TipoSolicitud_uuid = '$tipo'"
        $encargadoJulian = Ejecutar-Sql "select coalesce(uuidUsuario, 'nulo') from tiposSolicitudes where uuidTipoSolicitud = '$tipo'"
        Escribir-Resultado "el tipo se crea enlazado con la encargada academica y sin encargado de Julian (obtuvo $($r.Status), enlace $enlace, uuidUsuario $encargadoJulian)" (($r.Status -eq 200) -and ($enlace -eq "$tipoCa|$academico") -and ($encargadoJulian -eq "nulo"))

        $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/$tipo" -Token $tokenRoot
        $leido = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el enlace se consulta con su proceso y su encargada (obtuvo $($r.Status), $($leido.procesoAcademicoUuid), $($leido.encargadoAcademico.uuidUsuario))" (($r.Status -eq 200) -and ($leido.procesoAcademicoUuid -eq $tipoCa) -and ($leido.encargadoAcademico.uuidUsuario -eq $academico))
        $r = Invoke-Api -Metodo GET -Ruta "catalogos-academicos/tipos-solicitud-consejo/$([guid]::NewGuid().ToString())" -Token $tokenRoot
        Escribir-Resultado "un tipo sin enlace responde 204 (obtuvo $($r.Status))" ($r.Status -eq 204)

        $r = Invoke-Api -Metodo POST -Ruta "tipos/solicitudes" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo "$nombreTipo segundo" $funcionarioJulian.Uuid $tipoCa)
        $segundo = [int](Ejecutar-Sql "select count(*) from tiposSolicitudes where nombre = '$nombreTipo segundo'")
        Escribir-Resultado "solo un tipo puede quedar enlazado: codigo 4 y no se crea el segundo (obtuvo $($r.Status) codigo $(Codigo-Error $r), tipos $segundo)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ($segundo -eq 0))

        $r = Invoke-Api -Metodo PUT -Ruta "tipos/solicitudes/$tipo" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo $nombreTipo $funcionarioJulian.Uuid $null)
        $enlace = Ejecutar-Sql "select concat(TipoSolicitudAcademica_uuid, '|', coalesce(EncargadoAcademico_uuid, '')) from TIPO_SOLICITUD_CONSEJO where TipoSolicitud_uuid = '$tipo'"
        $encargadoJulian = Ejecutar-Sql "select coalesce(uuidUsuario, 'nulo') from tiposSolicitudes where uuidTipoSolicitud = '$tipo'"
        Escribir-Resultado "editar sin el campo conserva el enlace y con un Funcionario de Julian lo guarda en su columna (obtuvo $($r.Status), enlace $enlace, uuidUsuario $encargadoJulian)" (($r.Status -eq 200) -and ($enlace -eq "$tipoCa|") -and ($encargadoJulian -eq $funcionarioJulian.Uuid))
        $r = Invoke-Api -Metodo PUT -Ruta "tipos/solicitudes/$tipo" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo $nombreTipo $academico $tipoCa)
        $enlace = Ejecutar-Sql "select concat(TipoSolicitudAcademica_uuid, '|', coalesce(EncargadoAcademico_uuid, '')) from TIPO_SOLICITUD_CONSEJO where TipoSolicitud_uuid = '$tipo'"
        $encargadoJulian = Ejecutar-Sql "select coalesce(uuidUsuario, 'nulo') from tiposSolicitudes where uuidTipoSolicitud = '$tipo'"
        Escribir-Resultado "volver a la encargada academica deja nulo el encargado de Julian (obtuvo $($r.Status), enlace $enlace, uuidUsuario $encargadoJulian)" (($r.Status -eq 200) -and ($enlace -eq "$tipoCa|$academico") -and ($encargadoJulian -eq "nulo"))

        Probar-RutaConsejo $sol $fila

        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir-consejo" -Token $tokenRoot -Cuerpo $remision
        Escribir-Resultado "el Secretario General no remite al Consejo (403, obtuvo $($r.Status))" ($r.Status -eq 403)
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo $remision
        $detalle = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el Funcionario Academico remite al Consejo y la solicitud queda EN_REVISION_CONSEJO (obtuvo $($r.Status), detalle $($detalle.solicitud.etapaCodigo), etapa $(Etapa-De $sol))" (($r.Status -eq 200) -and ($detalle.solicitud.etapaCodigo -eq "EN_REVISION_CONSEJO") -and ((Etapa-De $sol) -eq "EN_REVISION_CONSEJO"))
        $evaluada = Ejecutar-Sql "select concat(numeroFaltas, '|', nota) from ASIGNATURA_SOLICITUD_ACADEMICA where uuidAsignaturaSolicitud = '$fila'"
        $historial = Ejecutar-Sql "select accion from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$sol' and accion = 'REMITIR_CONSEJO'"
        Escribir-Resultado "la evaluacion queda guardada y el historial trae REMITIR_CONSEJO (obtuvo $evaluada, $historial)" (($evaluada -eq "2|3.5") -and ($historial -eq "REMITIR_CONSEJO"))

        $espejo = Ejecutar-Sql "select Solicitud_uuid from REMISION_CONSEJO where SolicitudAcademica_uuid = '$sol'"
        $datos = Ejecutar-Sql "select concat(s.estado, '|', s.uuidTipoSolicitud, '|', coalesce(s.uuidUsuario, 'nulo'), '|', s.consecutivo, '|', i.numeroDocumento, '|', i.correoElectronico, '|', coalesce(s.uuidOrdenDelDia, 'nulo')) from solicitudes s join informacionSolicitantes i on i.uuidInformacionSolicitante = s.uuidInformacionSolicitante where s.uuidSolicitud = '$espejo'"
        $esperado = "$Global:PendienteOrden|$tipo|nulo|$($radicada.radicado)|5$sufijo|rce$sufijo@unicauca.edu.co|nulo"
        Escribir-Resultado "la espejo queda pendiente al orden del dia con el tipo enlazado y los datos del estudiante (obtuvo $datos)" ($espejo -and ($datos -eq $esperado))
        $descripcion = Ejecutar-Sql "select descripcion from solicitudes where uuidSolicitud = '$espejo'"
        Escribir-Resultado "la descripcion de la espejo es general: el estudiante solicita la cancelacion como repitente, sin asignaturas ni motivo (obtuvo $descripcion)" (($descripcion -like "El estudiante *solicita al Consejo de Facultad la cancelaci*en calidad de repitente.") -and ($descripcion -notlike "*Motivo de prueba*") -and ($descripcion -notlike "*Asignaturas:*"))
        $anexos = @(Ejecutar-Sql "select urlAnexo from anexos where uuidSolicitud = '$espejo' order by nombre")
        $carpetaEspejo = Join-Path $Global:CarpetaAnexos $espejo
        $enDisco = @($anexos | Where-Object { Test-Path (Join-Path $carpetaEspejo ($_.Substring($_.LastIndexOf("/") + 1))) }).Count
        Escribir-Resultado "la espejo tiene el formato firmado y el soporte copiados en su carpeta (obtuvo $($anexos.Count) anexos, $enDisco en disco)" (($anexos.Count -eq 2) -and ($enDisco -eq 2))
        $urlFormato = Ejecutar-Sql "select urlAnexo from anexos where uuidSolicitud = '$espejo' and nombre like 'Formato de la solicitud%'"
        $rutaFormato = if ($urlFormato) { Join-Path $carpetaEspejo ($urlFormato.Substring($urlFormato.LastIndexOf("/") + 1)) } else { $null }
        $cabecera = if ($rutaFormato -and (Test-Path $rutaFormato)) { [System.Text.Encoding]::ASCII.GetString([System.IO.File]::ReadAllBytes($rutaFormato), 0, 4) } else { "" }
        $distinto = $rutaFormato -and (Test-Path $rutaFormato) -and ((Get-Item $rutaFormato).Length -ne (Get-Item $formato).Length)
        Escribir-Resultado "el formato de la espejo es el actualizado por el funcionario, en PDF y distinto del que subio el estudiante (obtuvo $cabecera, $distinto)" (($cabecera -eq "%PDF") -and $distinto)

        $r = Invoke-Api -Metodo GET -Ruta "solicitudes/estado?estado=$([uri]::EscapeDataString($Global:PendienteOrden))" -Token $tokenRoot
        $pendientes = if ($r.Status -eq 200) { @((Leer-Json $r) | ForEach-Object { $_.uuidSolicitud }) } else { @() }
        Escribir-Resultado "la espejo aparece en las pendientes del orden del dia de Julian (obtuvo $($r.Status), $($pendientes -contains $espejo))" (($r.Status -eq 200) -and ($pendientes -contains $espejo))

        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$sol" -Token $tokenEstudiante
        $vista = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el estudiante ve EN_REVISION_CONSEJO (obtuvo $($r.Status), $($vista.solicitud.etapaCodigo))" (($r.Status -eq 200) -and ($vista.solicitud.etapaCodigo -eq "EN_REVISION_CONSEJO"))

        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo $remision
        $remisiones = Ejecutar-Sql "select count(*) from REMISION_CONSEJO where SolicitudAcademica_uuid = '$sol'"
        Escribir-Resultado "no se remite dos veces: codigo 4 y una sola espejo (obtuvo $($r.Status) codigo $(Codigo-Error $r), remisiones $remisiones)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ($remisiones -eq "1"))
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/remitir" -Token $tokenAcademico -Cuerpo $remision
        Escribir-Resultado "ya en el Consejo no se puede remitir al Decano: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4"))

        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$([guid]::NewGuid().ToString())" -Token $tokenRoot
        Escribir-Resultado "una solicitud que no vino del Consejo no tiene detalle del Consejo (204, obtuvo $($r.Status))" ($r.Status -eq 204)
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$espejo" -Token $tokenRoot
        $consejo = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el Secretario General ve la espejo con su radicado, sus asignaturas y sin orden todavia (obtuvo $($r.Status), $($consejo.radicado), $(@($consejo.asignaturas).Count) asignaturas, orden $($consejo.ordenDelDia))" (($r.Status -eq 200) -and ($consejo.radicado -eq $radicada.radicado) -and (@($consejo.asignaturas).Count -eq 1) -and ($consejo.asignaturas[0].asignaturaSolicitudUuid -eq $fila) -and ($null -eq $consejo.ordenDelDia))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$espejo" -Token $tokenAcademico
        Escribir-Resultado "el Funcionario Academico no ve el detalle del Consejo (403, obtuvo $($r.Status))" ($r.Status -eq 403)

        $decision = @{ decisiones = @(@{ asignaturaSolicitudUuid = $fila; aprobada = $true }); consecutivoFiet = "T11-$sufijo" }
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejo/decision" -Token $decano.Token -Cuerpo $decision
        Escribir-Resultado "sin orden del dia no se registra la decision: codigo 4 y sigue EN_REVISION_CONSEJO (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $sol) -eq "EN_REVISION_CONSEJO"))

        $orden = [guid]::NewGuid().ToString()
        Ejecutar-Sql ("insert into ordenesDelDia (uuidOrdenDelDia, ciudad, descripcion, estado, fecha, fechaCreacion, horaFin, horaInicio, lugarReunion, nombre, numeroActa) " +
                "values ('$orden', 'Popayan', 'Orden T11', 1, '2026-11-20', now(), '10:00', '08:00', 'Sala T11', 'Orden T11 $sufijo', '045'); " +
                "update solicitudes set uuidOrdenDelDia = '$orden', estado = 'AGREGADO EN EL ORDEN DEL D$([char]0x00CD)A' where uuidSolicitud = '$espejo';") | Out-Null
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejo/decision" -Token $tokenAcademico -Cuerpo $decision
        Escribir-Resultado "el Funcionario Academico no registra la decision del Consejo (403, obtuvo $($r.Status))" ($r.Status -eq 403)
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejo/decision" -Token $decano.Token -Cuerpo @{ decisiones = @() }
        Escribir-Resultado "sin decisiones por asignatura no se registra nada: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $sol) -eq "EN_REVISION_CONSEJO"))
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejo/decision" -Token $decano.Token -Cuerpo $decision
        $decidida = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el Decano registra la decision del Consejo y la solicitud queda APROBADA_POR_CONSEJO (obtuvo $($r.Status), $($decidida.etapaCodigo), $(Etapa-De $sol), aprobada $($decidida.asignaturas[0].aprobada))" (($r.Status -eq 200) -and ($decidida.etapaCodigo -eq "APROBADA_POR_CONSEJO") -and ((Etapa-De $sol) -eq "APROBADA_POR_CONSEJO") -and ($decidida.asignaturas[0].aprobada -eq $true))
        $respuestaJulian = Ejecutar-Sql "select concat(uuidRespuesta, '|', consecutivoFiet, '|', (tipoRespuesta like 'Resoluci%'), '|', (respuestaConsejo like 'El Consejo de Facultad en la sesi%n del 20 de noviembre de 2026, acta N% 045, aprueba la cancelaci%$($radicada.radicado)%')) from respuestas where uuidSolicitud = '$espejo'"
        $uuidRespuesta = ($respuestaJulian -split "\|")[0]
        Escribir-Resultado "la respuesta de Julian queda con el texto del Consejo, la sesion, el acta y el consecutivo (obtuvo $respuestaJulian)" ($respuestaJulian -eq "$uuidRespuesta|T11-$sufijo|1|1")
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejo/decision" -Token $tokenRoot -Cuerpo $decision
        Escribir-Resultado "la decision no se registra dos veces: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$sol" -Token $tokenEstudiante
        $vista = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "el estudiante sigue viendo EN_REVISION_CONSEJO tras la decision (obtuvo $($vista.solicitud.etapaCodigo))" ($vista.solicitud.etapaCodigo -eq "EN_REVISION_CONSEJO")

        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/resoluciones/borradores" -Token $tokenAcademico -Cuerpo @{}
        $borrador = if ($r.Status -eq 200) { @(Leer-Json $r)[0] } else { $null }
        Escribir-Resultado "el borrador de la Resolucion trae el texto del Consejo, la sesion, el acta y el consecutivo como numero (obtuvo $($r.Status), numero $($borrador.numero))" (($r.Status -eq 200) -and ($borrador.numero -eq "T11-$sufijo") -and ($borrador.preambulo -like "El Consejo de la Facultad*") -and ($borrador.considerandos -like "*matriculada en calidad de*el Consejo de la Facultad de Ingenier*decide aceptar la cancelaci*") -and ($borrador.articulosSiguientes -like "*reposici*ante el Consejo de Facultad*") -and ($borrador.cargoFirmante -eq "Presidente Consejo de Facultad"))

        $rs = Remitir-Secretaria $sol $tokenAcademico -SinFirmados
        Escribir-Resultado "sin la Resolucion ni el formato firmados por el Decano el encargado no remite a la Secretaria (obtuvo $($rs.Status), etapa $(Etapa-De $sol))" (($rs.Status -ne 200) -and ((Etapa-De $sol) -eq "APROBADA_POR_CONSEJO"))
        $subida = Subir-Firmados $sol $tokenAcademico
        Escribir-Resultado "el encargado sube la Resolucion y el formato firmados por el Decano con la decision del Consejo (obtuvo $($subida.Resolucion) y $($subida.Formato))" (($subida.Resolucion -eq 200) -and ($subida.Formato -eq 200))
        $resolucionPdf = $script:ultimaResolucion
        $rs = Remitir-Secretaria $sol $tokenAcademico -SinFirmados -SinAjustes
        Escribir-Resultado "sin las situaciones de la aprobada el encargado no remite a la Secretaria: codigo 4 (obtuvo $($rs.Status) codigo $(Codigo-Error $rs), etapa $(Etapa-De $sol))" (($rs.Status -ne 200) -and ((Codigo-Error $rs) -eq "4") -and ((Etapa-De $sol) -eq "APROBADA_POR_CONSEJO"))
        $rs = Remitir-Secretaria $sol $tokenAcademico -SinFirmados
        $nueva = Ejecutar-Sql "select count(*) from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$sol' and aprobadaPorDecano = 1 and SituacionNuevaMatricula_uuid is not null and SituacionCancelar_uuid is not null"
        Escribir-Resultado "el encargado remite a la Secretaria con todo firmado y las situaciones de la aprobada (obtuvo $($rs.Status), etapa $(Etapa-De $sol), aprobadas con situaciones $nueva)" (($rs.Status -eq 200) -and ((Etapa-De $sol) -eq "RESOLUCION_PROYECTADA_APROBADA") -and ($nueva -eq "1"))
        $otraResolucion = Nuevo-Pdf "otra resolucion"; $archivos += $otraResolucion
        $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$otraResolucion;type=application/pdf") -Ruta "solicitudes-academicas/$sol/resolucion" -Token $secretaria.Token
        Escribir-Resultado "la Secretaria ya no sube ni cambia la Resolucion (obtuvo $($r1.Status))" ($r1.Status -ne 200)
        $ahora = [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, "SA Pacific Standard Time")
        $situacionesCancelar = @(Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where ambito = 'CANCELACION' order by codigo")
        $conAjustes = @{
            mensaje = "Acerquese a la Decanatura T11"; enviarMensaje = $true
            ajustes = @(@{ asignaturaSolicitudUuid = $fila; situacionMatriculaUuid = $situaciones[0]; situacionCancelarUuid = $situacionesCancelar[0]; situacionNuevaMatriculaUuid = $situaciones[0] })
            programacion = @{ fechaProgramada = $ahora.AddHours(2).ToString("yyyy-MM-ddTHH:mm:ss"); numeroResolucion = "T11-1"; anioResolucion = $ahora.Year; decision = "aprueba la" }
        }
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/responder" -Token $secretaria.Token -Cuerpo $conAjustes
        Escribir-Resultado "la Secretaria no cambia las situaciones al responder: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $sol) -eq "RESOLUCION_PROYECTADA_APROBADA"))
        $respuesta = @{
            mensaje = "Acerquese a la Decanatura T11"; enviarMensaje = $true
            programacion = @{ fechaProgramada = $ahora.AddHours(2).ToString("yyyy-MM-ddTHH:mm:ss"); numeroResolucion = "T11-1"; anioResolucion = $ahora.Year; decision = "aprueba la" }
        }
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/responder" -Token $tokenAcademico -Cuerpo $respuesta
        Escribir-Resultado "el encargado ya no envia la respuesta (obtuvo $($r.Status), etapa $(Etapa-De $sol))" (($r.Status -ne 200) -and ((Etapa-De $sol) -eq "RESOLUCION_PROYECTADA_APROBADA"))
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$sol/funcionario/responder" -Token $secretaria.Token -Cuerpo $respuesta
        Escribir-Resultado "la Secretaria envia la respuesta como despues del Decano y la solicitud queda APROBADA (obtuvo $($r.Status), etapa $(Etapa-De $sol))" (($r.Status -eq 200) -and ((Etapa-De $sol) -eq "APROBADA"))
        $cierre = Ejecutar-Sql "select concat(s.estado, '|', coalesce(r.urlRespuesta, 'nula')) from solicitudes s join respuestas r on r.uuidSolicitud = s.uuidSolicitud where s.uuidSolicitud = '$espejo'"
        $partes = $cierre -split "\|"
        $archivoRespuesta = if ($partes.Count -eq 2 -and $partes[1] -ne "nula") { Join-Path $Global:CarpetaBackend ("uploads\respuestas\$uuidRespuesta\" + $partes[1].Substring($partes[1].LastIndexOf("/") + 1)) } else { "" }
        $mismaResolucion = $archivoRespuesta -and (Test-Path $archivoRespuesta) -and ((Get-Item $archivoRespuesta).Length -eq (Get-Item $resolucionPdf).Length)
        Escribir-Resultado "la espejo queda RESPONDIDA con la Resolucion adjunta a su respuesta (obtuvo $($partes[0]), $($partes[1]), archivo $mismaResolucion)" (($partes[0] -eq "RESPONDIDA") -and ($partes[1] -like "*respuestas/$uuidRespuesta/*") -and $mismaResolucion)
        $r = Invoke-Api -Metodo GET -Ruta "respuestas/solicitud/$espejo" -Token $tokenRoot
        Escribir-Resultado "Julian ve la respuesta de la espejo con su archivo (obtuvo $($r.Status))" (($r.Status -eq 200) -and ((Leer-Json $r).urlRespuesta -like "*respuestas/$uuidRespuesta/*"))

        $respuestasCreadas += $uuidRespuesta

        $r = Invoke-Api -Metodo PUT -Ruta "tipos/solicitudes/$tipo" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo $nombreTipo $funcionarioJulian.Uuid $tipoCa)
        Escribir-Resultado "A: el tipo enlazado queda con el Funcionario de Julian como encargado (obtuvo $($r.Status))" ($r.Status -eq 200)
        $estA = Nuevo-EstudianteConsejo -Token $tokenRoot -Programa $programa.uuidProgramaAcademico -Sufijo $sufijo -Letra "a" -Digito "6"
        $usernames += $estA.Username; $codigos += $estA.Codigo
        $radA = Radicar-Cancelacion -Estudiante $estA -Sufijo $sufijo
        $solA = $radA.Sol; $solicitudes += $solA; $archivos += $radA.Formato
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solA/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $radA.Fila $sitConsejo)
        $espejoA = Espejo-De $solA
        Escribir-Resultado "A: el Funcionario Academico del proceso remite y la espejo lleva al Funcionario de Julian (radicada $($radA.Listo), obtuvo $($r.Status), encargados $(Encargados-De $solA))" ($radA.Listo -and ($r.Status -eq 200) -and ((Encargados-De $solA) -eq "$($funcionarioJulian.Uuid)|nulo"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solA" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: antes de la decision el Funcionario de Julian no ve la solicitud: codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))
        Agregar-AOrden $espejoA $orden
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoA/decision" -Token $tokenRoot -Cuerpo @{ decisiones = @(@{ asignaturaSolicitudUuid = $radA.Fila; aprobada = $true }); consecutivoFiet = "T11A-$sufijo" }
        $decididaA = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "A: el Secretario General decide y el detalle del Consejo trae al encargado de Julian (obtuvo $($r.Status), etapa $(Etapa-De $solA), encargado $($decididaA.encargado.tipo))" (($r.Status -eq 200) -and ((Etapa-De $solA) -eq "APROBADA_POR_CONSEJO") -and ($decididaA.encargado.uuidUsuario -eq $funcionarioJulian.Uuid) -and ($decididaA.encargado.tipo -eq "FUNCIONARIO"))
        $respuestaA = Ejecutar-Sql "select uuidRespuesta from respuestas where uuidSolicitud = '$espejoA'"
        $respuestasCreadas += $respuestaA
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$espejoA" -Token $funcionarioJulian.Token
        $consultaA = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "A: el Funcionario de Julian encargado consulta la espejo y obtiene la solicitud academica (obtuvo $($r.Status), $($consultaA.uuidSolicitudAcademica))" (($r.Status -eq 200) -and ($consultaA.uuidSolicitudAcademica -eq $solA))

        $filaBandeja = @(@(Bandeja-De $funcionarioJulian.Token) | Where-Object { $_.uuidSolicitudAcademica -eq $solA })
        Escribir-Resultado "A: el Funcionario de Julian la ve en su bandeja con Pendiente Resolucion (obtuvo $($filaBandeja.Count), $($filaBandeja.etiqueta))" (($filaBandeja.Count -eq 1) -and ($filaBandeja[0].etiqueta -like "Pendiente Resoluci*"))
        $filaAcademico = @(@(Bandeja-De $tokenAcademico) | Where-Object { $_.uuidSolicitudAcademica -eq $solA })
        Escribir-Resultado "A: el Funcionario Academico que remitio la sigue viendo en su bandeja como En Consejo (obtuvo $($filaAcademico.Count), $($filaAcademico.etiqueta), $($filaAcademico.etapaCodigo))" (($filaAcademico.Count -eq 1) -and ($filaAcademico[0].etiqueta -eq "En Consejo") -and ($filaAcademico[0].etapaCodigo -eq "EN_REVISION_CONSEJO"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solA" -Token $tokenAcademico
        $consultaA = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "A: el Funcionario Academico que remitio abre el detalle solo para consulta, sin acciones (obtuvo $($r.Status), soloConsulta $($consultaA.solicitud.soloConsulta), acciones $(@($consultaA.solicitud.accionesDisponibles).Count))" (($r.Status -eq 200) -and ($consultaA.solicitud.soloConsulta -eq $true) -and (@($consultaA.solicitud.accionesDisponibles).Count -eq 0))
        $rr = Remitir-Secretaria $solA $tokenAcademico -SinFirmados
        Escribir-Resultado "A: en consulta no puede remitir a la Secretaria (obtuvo $($rr.Status), etapa $(Etapa-De $solA))" (($rr.Status -ne 200) -and ((Etapa-De $solA) -eq "APROBADA_POR_CONSEJO"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solA" -Token $funcionarioJulian.Token
        $vistaA = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "A: el Funcionario de Julian abre el detalle con el bloque del Consejo (obtuvo $($r.Status), acta $($vistaA.consejo.numeroActa), consecutivo $($vistaA.consejo.consecutivo), encargado $($vistaA.consejo.encargado.tipo))" (($r.Status -eq 200) -and ($vistaA.consejo.numeroActa -eq "045") -and ($vistaA.consejo.consecutivo -eq "T11A-$sufijo") -and ($vistaA.consejo.encargado.uuidUsuario -eq $funcionarioJulian.Uuid))
        $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/$solA/historial" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: el Funcionario de Julian ve el historial (obtuvo $($r.Status))" ($r.Status -eq 200)
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solA/funcionario/resoluciones/borradores" -Token $funcionarioJulian.Token -Cuerpo @{}
        $borradorA = if ($r.Status -eq 200) { @(Leer-Json $r)[0] } else { $null }
        Escribir-Resultado "A: el Funcionario de Julian genera el borrador de la Resolucion del Consejo (obtuvo $($r.Status), numero $($borradorA.numero))" (($r.Status -eq 200) -and ($borradorA.numero -eq "T11A-$sufijo"))
        $rs = Remitir-Secretaria $solA $funcionarioJulian.Token
        $subidaPor = Ejecutar-Sql "select FuncionarioAcademico_uuid from RESOLUCION_ACADEMICA where SolicitudAcademica_uuid = '$solA'"
        Escribir-Resultado "A: el Funcionario de Julian remite con la Resolucion firmada a su nombre (obtuvo $($rs.Status), etapa $(Etapa-De $solA), subida por $subidaPor)" (($rs.Status -eq 200) -and ((Etapa-De $solA) -eq "RESOLUCION_PROYECTADA_APROBADA") -and ($subidaPor -eq $funcionarioJulian.Uuid))
        $resolucionA = Nuevo-Pdf "resolucion A"; $archivos += $resolucionA
        $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$resolucionA;type=application/pdf") -Ruta "solicitudes-academicas/$solA/resolucion" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: el Funcionario de Julian ya no cambia la Resolucion despues de remitir (obtuvo $($r1.Status))" ($r1.Status -ne 200)
        $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$resolucionA;type=application/pdf") -Ruta "solicitudes-academicas/$solA/resolucion" -Token $secretaria2.Token
        Escribir-Resultado "A: la Secretaria tampoco la cambia (obtuvo $($r1.Status))" ($r1.Status -ne 200)
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solA/funcionario/responder" -Token $secretaria2.Token -Cuerpo (Respuesta-Final $radA.Fila $situaciones[0] $situacionesCancelar[0])
        $estadoA = Ejecutar-Sql "select estado from solicitudes where uuidSolicitud = '$espejoA'"
        Escribir-Resultado "A: la Secretaria envia la respuesta, la solicitud queda APROBADA y la espejo RESPONDIDA (obtuvo $($r.Status), etapa $(Etapa-De $solA), espejo $estadoA)" (($r.Status -eq 200) -and ((Etapa-De $solA) -eq "APROBADA") -and ($estadoA -eq "RESPONDIDA"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solA/funcionario/notificacion" -Token $secretaria.Token
        $rj = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solA/funcionario/notificacion" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: cualquier Secretaria ve el panel de la notificacion y el Funcionario de Julian no (obtuvo $($r.Status) y $($rj.Status) codigo $(Codigo-Error $rj))" (($r.Status -eq 200) -and ($rj.Status -ne 200) -and ((Codigo-Error $rj) -eq "3"))
        $otroArchivo = Nuevo-Pdf "archivo a mano"; $archivos += $otroArchivo
        $r = Ejecutar-Curl -Argumentos @("-F", "archivo=@$otroArchivo;type=application/pdf") -Ruta "respuestas/$respuestaA/archivo" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: el Funcionario de Julian no sube a mano el archivo de la respuesta de la espejo: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -eq 500) -and ((Codigo-Error $r) -eq "4"))
        $r = Invoke-Api -Metodo PUT -Ruta "solicitudes/$espejoA" -Token $funcionarioJulian.Token -Cuerpo @{ nombre = "Espejo editada a mano"; estado = "RESPONDIDA" }
        Escribir-Resultado "A: el Funcionario de Julian no edita la espejo: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4"))

        $estD = Nuevo-EstudianteConsejo -Token $tokenRoot -Programa $programa.uuidProgramaAcademico -Sufijo $sufijo -Letra "d" -Digito "7"
        $usernames += $estD.Username; $codigos += $estD.Codigo
        $radD = Radicar-Cancelacion -Estudiante $estD -Sufijo $sufijo
        $solD = $radD.Sol; $solicitudes += $solD; $archivos += $radD.Formato
        $r1 = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solD/funcionario/remitir" -Token $tokenAcademico -Cuerpo (Remision-De $radD.Fila $sitPrimera)
        $r2 = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solD/decano/aprobar" -Token $decano.Token -Cuerpo @{ decisiones = @(@{ asignaturaSolicitudUuid = $radD.Fila; aprobada = $true }) }
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solD" -Token $funcionarioJulian.Token
        Escribir-Resultado "A: en una solicitud que paso por el Decano el Funcionario de Julian recibe codigo 3 (remitir $($r1.Status), decano $($r2.Status), etapa $(Etapa-De $solD), obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r1.Status -eq 200) -and ($r2.Status -eq 200) -and ((Etapa-De $solD) -eq "APROBADA_POR_DECANO") -and ($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solD/funcionario/resoluciones/borradores" -Token $funcionarioJulian.Token -Cuerpo @{}
        Escribir-Resultado "A: tampoco genera su Resolucion: codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))
        $enBandejaJulian = @(@(Bandeja-De $funcionarioJulian.Token) | Where-Object { $_.uuidSolicitudAcademica -eq $solD }).Count
        Escribir-Resultado "A: ni la ve en su bandeja (obtuvo $enBandejaJulian)" ($enBandejaJulian -eq 0)

        $cuerpoAcademico2 = @{
            nombres = "Segunda"; apellidos = "Encargada $sufijo"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "3$sufijo"
            telefono = "+573000000000"; correoElectronico = "ecb$sufijo@unicauca.edu.co"; username = "ecb$sufijo"; password = "Clave12345"; cargo = "DepT11B $sufijo"
        }
        $usernames += "ecb$sufijo"
        $r = Invoke-Api -Metodo POST -Ruta "funcionarios-academicos" -Token $tokenRoot -Cuerpo $cuerpoAcademico2
        if ($r.Status -ne 200) { throw "No se pudo crear la segunda funcionaria academica ($($r.Status)): $($r.Body)" }
        $academico2 = (Leer-Json $r).uuidUsuario
        $tokenAcademico2 = Iniciar-Sesion -Usuario "ecb$sufijo" -Clave "Clave12345"
        $r = Invoke-Api -Metodo PUT -Ruta "tipos/solicitudes/$tipo" -Token $tokenRoot -Cuerpo (Cuerpo-Tipo $nombreTipo $academico2 $tipoCa)
        Escribir-Resultado "B: el tipo enlazado queda con la segunda Funcionaria Academica como encargada (obtuvo $($r.Status))" ($r.Status -eq 200)
        $estB = Nuevo-EstudianteConsejo -Token $tokenRoot -Programa $programa.uuidProgramaAcademico -Sufijo $sufijo -Letra "b" -Digito "8"
        $usernames += $estB.Username; $codigos += $estB.Codigo
        $radB = Radicar-Cancelacion -Estudiante $estB -Sufijo $sufijo
        $solB = $radB.Sol; $solicitudes += $solB; $archivos += $radB.Formato
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solB/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $radB.Fila $sitConsejo)
        $espejoB = Espejo-De $solB
        Escribir-Resultado "B: al remitir la encargada academica queda en la remision y la espejo sin Funcionario (radicada $($radB.Listo), obtuvo $($r.Status), encargados $(Encargados-De $solB))" ($radB.Listo -and ($r.Status -eq 200) -and ((Encargados-De $solB) -eq "nulo|$academico2"))
        $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/consejo/$espejoB/encargado" -Token $tokenAcademico -Cuerpo @{ encargadoUuid = $funcionarioJulian.Uuid }
        Escribir-Resultado "B: el Funcionario Academico no reasigna el encargado (403, obtuvo $($r.Status))" ($r.Status -eq 403)
        Agregar-AOrden $espejoB $orden
        $decisionB = @{ decisiones = @(@{ asignaturaSolicitudUuid = $radB.Fila; aprobada = $true }); consecutivoFiet = "T11B-$sufijo"; indicaciones = "Mensaje del Consejo T11"; encargadoUuid = $funcionarioJulian.Uuid }
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoB/decision" -Token $tokenRoot -Cuerpo $decisionB
        $decididaB = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "B: la decision con encargado lo pasa al Funcionario de Julian (obtuvo $($r.Status), etapa $(Etapa-De $solB), encargados $(Encargados-De $solB), respuesta $($decididaB.encargado.tipo))" (($r.Status -eq 200) -and ((Etapa-De $solB) -eq "APROBADA_POR_CONSEJO") -and ((Encargados-De $solB) -eq "$($funcionarioJulian.Uuid)|nulo") -and ($decididaB.encargado.tipo -eq "FUNCIONARIO"))
        $respuestaB = Ejecutar-Sql "select uuidRespuesta from respuestas where uuidSolicitud = '$espejoB'"
        $respuestasCreadas += $respuestaB
        $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/consejo/$espejoB/encargado" -Token $decano.Token -Cuerpo @{ encargadoUuid = $estB.Uuid }
        Escribir-Resultado "B: un usuario que no es ni Funcionario ni Funcionario Academico no queda de encargado: codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r), encargados $(Encargados-De $solB))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3") -and ((Encargados-De $solB) -eq "$($funcionarioJulian.Uuid)|nulo"))
        $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/consejo/$solB/encargado" -Token $decano.Token -Cuerpo @{ encargadoUuid = $academico2 }
        Escribir-Resultado "B: con el uuid de una solicitud que no es espejo responde codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))
        $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/consejo/$espejoB/encargado" -Token $decano.Token -Cuerpo @{ encargadoUuid = $academico2 }
        $reasignada = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        $logReasignar = [int](Ejecutar-Sql "select count(*) from logs where accion = 'Reasignar encargado de solicitud del Consejo' and resultado like '%$espejoB%'")
        Escribir-Resultado "B: el Decano la devuelve a la encargada academica con su log (obtuvo $($r.Status), encargados $(Encargados-De $solB), respuesta $($reasignada.encargado.tipo), logs $logReasignar)" (($r.Status -eq 200) -and ((Encargados-De $solB) -eq "nulo|$academico2") -and ($reasignada.encargado.tipo -eq "FUNCIONARIO_ACADEMICO") -and ($logReasignar -ge 2))
        $enBandejaJulian = @(@(Bandeja-De $funcionarioJulian.Token) | Where-Object { $_.uuidSolicitudAcademica -eq $solB }).Count
        $enBandejaAcademica2 = @(@(Bandeja-De $tokenAcademico2) | Where-Object { $_.uuidSolicitudAcademica -eq $solB }).Count
        Escribir-Resultado "B: la ve la encargada academica y ya no el Funcionario de Julian (obtuvo $enBandejaAcademica2 y $enBandejaJulian)" (($enBandejaAcademica2 -eq 1) -and ($enBandejaJulian -eq 0))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$espejoB" -Token $funcionarioJulian.Token
        Escribir-Resultado "B: el Funcionario de Julian que ya no es encargado no obtiene la espejo: 204 (obtuvo $($r.Status))" ($r.Status -eq 204)
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/consejo/$espejoB" -Token $tokenAcademico2
        Escribir-Resultado "B: la Funcionaria Academica no consulta la espejo (403, obtuvo $($r.Status))" ($r.Status -eq 403)
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solB" -Token $tokenAcademico2
        $vistaB = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "B: el bloque del Consejo trae el acta, el mensaje y la encargada (obtuvo $($r.Status), acta $($vistaB.consejo.numeroActa), mensaje $($vistaB.consejo.mensaje), encargada $($vistaB.consejo.encargado.tipo))" (($r.Status -eq 200) -and ($vistaB.consejo.numeroActa -eq "045") -and ($vistaB.consejo.mensaje -eq "Mensaje del Consejo T11") -and ($vistaB.consejo.encargado.uuidUsuario -eq $academico2) -and ($vistaB.consejo.encargado.tipo -eq "FUNCIONARIO_ACADEMICO"))
        $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solB" -Token $estB.Token
        $vistaEstudiante = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
        Escribir-Resultado "B: el estudiante no recibe el bloque del Consejo (obtuvo $($r.Status), consejo $($vistaEstudiante.consejo))" (($r.Status -eq 200) -and ($null -eq $vistaEstudiante.consejo))
        $rs = Remitir-Secretaria $solB $tokenAcademico2
        Escribir-Resultado "B: la encargada academica remite con todo firmado (obtuvo $($rs.Status), etapa $(Etapa-De $solB))" (($rs.Status -eq 200) -and ((Etapa-De $solB) -eq "RESOLUCION_PROYECTADA_APROBADA"))
        $r1 = [pscustomobject]@{ Status = 200 }; $r2 = [pscustomobject]@{ Status = 200 }
        $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solB/funcionario/responder" -Token $secretaria.Token -Cuerpo (Respuesta-Final $radB.Fila $situaciones[0] $situacionesCancelar[0])
        $estadoB = Ejecutar-Sql "select estado from solicitudes where uuidSolicitud = '$espejoB'"
        Escribir-Resultado "B: la Secretaria envia la respuesta y la espejo queda RESPONDIDA (subidas $($r1.Status) y $($r2.Status), obtuvo $($r.Status), etapa $(Etapa-De $solB), espejo $estadoB)" (($r1.Status -eq 200) -and ($r2.Status -eq 200) -and ($r.Status -eq 200) -and ((Etapa-De $solB) -eq "APROBADA") -and ($estadoB -eq "RESPONDIDA"))
        $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/consejo/$espejoB/encargado" -Token $tokenRoot -Cuerpo @{ encargadoUuid = $funcionarioJulian.Uuid }
        Escribir-Resultado "B: con la solicitud terminada no se cambia el encargado: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r), encargados $(Encargados-De $solB))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Encargados-De $solB) -eq "nulo|$academico2"))
    } else {
        Write-Host "Aviso: la base ya tiene un tipo enlazado al Consejo; no se crea otro ni se remite"
    }

    $estD = Nuevo-EstudianteConsejo -Token $tokenRoot -Programa $programa.uuidProgramaAcademico -Sufijo $sufijo -Letra "f" -Digito "2"
    $usernames += $estD.Username; $codigos += $estD.Codigo
    $radDev = Radicar-Cancelacion -Estudiante $estD -Sufijo $sufijo
    $solDev = $radDev.Sol; $solicitudes += $solDev; $archivos += $radDev.Formato
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solDev/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $radDev.Fila $sitConsejo)
    $espejoDev = Espejo-De $solDev
    $anexosEspejo = if ($espejoDev) { Ejecutar-Sql "select count(*) from anexos where uuidSolicitud = '$espejoDev'" } else { "0" }
    Escribir-Resultado "B7: la solicitud remitida queda pendiente al orden del dia con sus anexos (radicada $($radDev.Listo), obtuvo $($r.Status), espejo $espejoDev, anexos $anexosEspejo)" ($radDev.Listo -and ($r.Status -eq 200) -and $espejoDev -and ([int]$anexosEspejo -ge 1) -and (Test-Path (Join-Path $Global:CarpetaAnexos $espejoDev)))

    $rutaDevolver = "cancelaciones-asignatura/consejo/$espejoDev/devolver"
    $motivoDev = "Falta el soporte del motivo T11"
    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Token $decano.Token -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: el Decano no devuelve la solicitud (403, obtuvo $($r.Status))" ($r.Status -eq 403)
    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Token $tokenAcademico -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: el Funcionario Academico no devuelve la solicitud (403, obtuvo $($r.Status))" ($r.Status -eq 403)
    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: sin token 401 (obtuvo $($r.Status))" ($r.Status -eq 401)
    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Token $tokenRoot -Cuerpo @{ motivo = "  " }
    Escribir-Resultado "B7: sin motivo no se devuelve: codigo 4, sigue EN_REVISION_CONSEJO y la espejo sigue (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $solDev), espejo $(Espejo-De $solDev))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*motivo*") -and ((Etapa-De $solDev) -eq "EN_REVISION_CONSEJO") -and ((Espejo-De $solDev) -eq $espejoDev))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$solDev/devolver" -Token $tokenRoot -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: con el uuid de una solicitud que no es espejo responde codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))

    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Token $tokenRoot -Cuerpo @{ motivo = $motivoDev }
    $devuelta = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    Escribir-Resultado "B7: el Secretario General devuelve y la solicitud vuelve a RADICADA (obtuvo $($r.Status), respuesta $($devuelta.etapaCodigo), etapa $(Etapa-De $solDev)) $(if ($r.Status -ne 200) { $r.Body })" (($r.Status -eq 200) -and ($devuelta.etapaCodigo -eq "RADICADA") -and ($devuelta.uuidSolicitudAcademica -eq $solDev) -and ((Etapa-De $solDev) -eq "RADICADA"))
    $restoEspejo = Ejecutar-Sql "select concat((select count(*) from REMISION_CONSEJO where SolicitudAcademica_uuid = '$solDev'), '|', (select count(*) from solicitudes where uuidSolicitud = '$espejoDev'), '|', (select count(*) from anexos where uuidSolicitud = '$espejoDev'))"
    Escribir-Resultado "B7: se borran la remision, la espejo y sus anexos (obtuvo $restoEspejo, carpeta $(Test-Path (Join-Path $Global:CarpetaAnexos $espejoDev)))" (($restoEspejo -eq "0|0|0") -and -not (Test-Path (Join-Path $Global:CarpetaAnexos $espejoDev)))
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes/estado?estado=$([uri]::EscapeDataString($Global:PendienteOrden))" -Token $tokenRoot
    $pendientes = if ($r.Status -eq 200) { @((Leer-Json $r) | ForEach-Object { $_.uuidSolicitud }) } else { @() }
    Escribir-Resultado "B7: ya no aparece en las pendientes del orden del dia (obtuvo $($r.Status) codigo $(Codigo-Error $r), $($pendientes -contains $espejoDev))" ((($r.Status -eq 200) -and ($pendientes -notcontains $espejoDev)) -or ((Codigo-Error $r) -eq "7"))
    $filaDev = Ejecutar-Sql "select concat(accion, '|', observaciones) from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$solDev' and accion = 'DEVOLVER_CONSEJO'"
    Escribir-Resultado "B7: el historial guarda DEVOLVER_CONSEJO con el motivo (obtuvo $filaDev)" ($filaDev -eq "DEVOLVER_CONSEJO|$motivoDev")

    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $tokenAcademico
    $vistaDev = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    Escribir-Resultado "B7: el Funcionario Academico ve el aviso de la devolucion con el motivo y ya no tiene bloque del Consejo (obtuvo $($r.Status), etapa $($vistaDev.solicitud.etapaCodigo), motivo $($vistaDev.devolucionConsejo.motivo))" (($r.Status -eq 200) -and ($vistaDev.solicitud.etapaCodigo -eq "RADICADA") -and ($vistaDev.devolucionConsejo.motivo -eq $motivoDev) -and $vistaDev.devolucionConsejo.fecha -and ($null -eq $vistaDev.consejo))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $estD.Token
    $vistaEst = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/$solDev/historial" -Token $estD.Token
    $filaEst = @((Leer-Json $r) | Where-Object { $_.accion -eq "DEVOLVER_CONSEJO" })
    Escribir-Resultado "B7: el estudiante ve RADICADA, sin aviso y sin el motivo en su historial (detalle $($vistaEst.solicitud.etapaCodigo), aviso $($null -ne $vistaEst.devolucionConsejo), filas $($filaEst.Count))" (($vistaEst.solicitud.etapaCodigo -eq "RADICADA") -and ($null -eq $vistaEst.devolucionConsejo) -and ($filaEst.Count -eq 1) -and (-not $filaEst[0].observaciones))
    $r = Invoke-Api -Metodo POST -Ruta $rutaDevolver -Token $tokenRoot -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: devolver otra vez la espejo borrada responde codigo 3 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3"))

    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solDev/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $radDev.Fila $sitConsejo)
    $espejoDev2 = Espejo-De $solDev
    Escribir-Resultado "B7: una nueva remision crea otra espejo pendiente (obtuvo $($r.Status), espejo nueva $($espejoDev2 -and ($espejoDev2 -ne $espejoDev)), etapa $(Etapa-De $solDev))" (($r.Status -eq 200) -and $espejoDev2 -and ($espejoDev2 -ne $espejoDev) -and ((Etapa-De $solDev) -eq "EN_REVISION_CONSEJO"))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $tokenAcademico
    Escribir-Resultado "B7: con la solicitud de nuevo en el Consejo ya no hay aviso de devolucion (obtuvo $($r.Status))" (($r.Status -eq 200) -and ($null -eq (Leer-Json $r).devolucionConsejo))
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/$solDev/historial" -Token $tokenAcademico
    $etapasDev = @((Leer-Json $r) | ForEach-Object { "$($_.accion):$($_.etapaCodigo)" }) -join ","
    Escribir-Resultado "B7: el historial reconstruye el ciclo de la devolucion (obtuvo $etapasDev)" (($r.Status -eq 200) -and ($etapasDev -like "*REMITIR_CONSEJO:EN_REVISION_CONSEJO*DEVOLVER_CONSEJO:RADICADA*REMITIR_CONSEJO:EN_REVISION_CONSEJO*"))

    if (-not $orden) {
        $orden = [guid]::NewGuid().ToString()
        Ejecutar-Sql ("insert into ordenesDelDia (uuidOrdenDelDia, ciudad, descripcion, estado, fecha, fechaCreacion, horaFin, horaInicio, lugarReunion, nombre, numeroActa) " +
                "values ('$orden', 'Popayan', 'Orden T11', 1, '2026-11-20', now(), '10:00', '08:00', 'Sala T11', 'Orden T11 $sufijo', '045')") | Out-Null
    }
    Agregar-AOrden $espejoDev2 $orden
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoDev2/devolver" -Token $tokenRoot -Cuerpo @{ motivo = $motivoDev }
    Escribir-Resultado "B7: ya agregada a una orden del dia no se devuelve: codigo 4 y sigue EN_REVISION_CONSEJO (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $solDev), espejo $((Espejo-De $solDev) -eq $espejoDev2))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*pendiente al orden*") -and ((Etapa-De $solDev) -eq "EN_REVISION_CONSEJO") -and ((Espejo-De $solDev) -eq $espejoDev2))

    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoDev2/decision" -Token $tokenRoot -Cuerpo @{ decisiones = @(@{ asignaturaSolicitudUuid = $radDev.Fila; aprobada = $true }); consecutivoFiet = "  "; encargadoUuid = $academico }
    $respuestasSinConsecutivo = Ejecutar-Sql "select count(*) from respuestas where uuidSolicitud = '$espejoDev2'"
    Escribir-Resultado "sin consecutivo FIET no se registra la decision: codigo 4, sigue EN_REVISION_CONSEJO y sin respuesta de Julian (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $solDev), respuestas $respuestasSinConsecutivo)" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Leer-Json $r).mensaje -like "*consecutivo FIET*") -and ((Etapa-De $solDev) -eq "EN_REVISION_CONSEJO") -and ($respuestasSinConsecutivo -eq "0"))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoDev2/decision" -Token $tokenRoot -Cuerpo @{ decisiones = @(@{ asignaturaSolicitudUuid = $radDev.Fila; aprobada = $true }); consecutivoFiet = "T11R-$sufijo"; encargadoUuid = $academico }
    Escribir-Resultado "B8: el Consejo aprueba y la encargada es la Funcionaria Academica de la prueba (obtuvo $($r.Status), etapa $(Etapa-De $solDev))" (($r.Status -eq 200) -and ((Etapa-De $solDev) -eq "APROBADA_POR_CONSEJO"))
    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/funcionario" -Token $tokenAcademico
    $filaBandeja = @((Leer-Json $r) | Where-Object { $_.uuidSolicitudAcademica -eq $solDev })
    Escribir-Resultado "B8: con la decision del Consejo la encargada ve Pendiente Resolucion (obtuvo $($r.Status), $($filaBandeja.etiqueta))" (($r.Status -eq 200) -and ($filaBandeja.Count -eq 1) -and ($filaBandeja[0].etiqueta -like "Pendiente Resoluci*"))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $tokenAcademico
    Escribir-Resultado "B8: la accion disponible es REMITIR_SECRETARIA (obtuvo $($r.Status), $(@((Leer-Json $r).solicitud.accionesDisponibles) -join ','))" (($r.Status -eq 200) -and (@((Leer-Json $r).solicitud.accionesDisponibles) -contains "REMITIR_SECRETARIA") -and (@((Leer-Json $r).solicitud.accionesDisponibles) -notcontains "ENVIAR_RESPUESTA"))

    $r = Remitir-Secretaria $solDev $tokenAcademico "Sin firmados" -SinFirmados
    Escribir-Resultado "B8: sin la Resolucion firmada por el Decano no se remite: codigo 4 y sigue APROBADA_POR_CONSEJO (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $solDev))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $solDev) -eq "APROBADA_POR_CONSEJO"))
    $imagen = Join-Path ([System.IO.Path]::GetTempPath()) ("t11_" + (Nuevo-Sufijo) + ".png"); $archivos += $imagen
    [System.IO.File]::WriteAllBytes($imagen, [byte[]](0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0))
    $r = Ejecutar-Curl -Argumentos @("-F", "archivo=@$imagen;type=image/png") -Ruta "solicitudes-academicas/$solDev/resolucion" -Token $tokenAcademico
    Escribir-Resultado "B8: una imagen no se acepta como Resolucion firmada: codigo 6 y sigue APROBADA_POR_CONSEJO (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "6") -and ((Etapa-De $solDev) -eq "APROBADA_POR_CONSEJO"))
    $r = Remitir-Secretaria $solDev $decano.Token -SinFirmados
    Escribir-Resultado "B8: el Decano no remite a la Secretaria (403, obtuvo $($r.Status))" ($r.Status -eq 403)
    $r = Remitir-Secretaria $solDev $estD.Token -SinFirmados
    Escribir-Resultado "B8: el estudiante no remite a la Secretaria (403, obtuvo $($r.Status))" ($r.Status -eq 403)
    $r = Remitir-Secretaria $solDev $tokenRoot -SinFirmados
    Escribir-Resultado "B8: el Secretario General no remite a la Secretaria (403, obtuvo $($r.Status))" ($r.Status -eq 403)
    $r = Remitir-Secretaria $solDev $tokenAcademico "Revisar el considerando T11"
    $remitida = if ($r.Status -eq 200) { $r.Body | ConvertFrom-Json } else { $null }
    Escribir-Resultado "B8: la encargada remite con el PDF y la solicitud queda RESOLUCION_PROYECTADA_APROBADA (obtuvo $($r.Status), respuesta $($remitida.etapaCodigo) $($remitida.radicado), etapa $(Etapa-De $solDev)) $(if ($r.Status -ne 200) { $r.Body })" (($r.Status -eq 200) -and ($remitida.etapaCodigo -eq "RESOLUCION_PROYECTADA_APROBADA") -and ($remitida.uuidSolicitudAcademica -eq $solDev) -and $remitida.radicado -and ((Etapa-De $solDev) -eq "RESOLUCION_PROYECTADA_APROBADA"))
    $formatoDecanoDev = Ejecutar-Sql "select a.uuidAnexoAcademico from ANEXO_ACADEMICO a join TIPO_ANEXO_ACADEMICO t on t.uuidTipoAnexoAcademico = a.TipoAnexoAcademico_uuid where a.SolicitudAcademica_uuid = '$solDev' and t.nombre = 'Formato firmado por el Decano'"
    $resolucionesRemitida = Ejecutar-Sql "select count(*) from RESOLUCION_ACADEMICA where SolicitudAcademica_uuid = '$solDev'"
    $filaRemision = Ejecutar-Sql "select concat(accion, '|', observaciones) from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$solDev' and accion = 'REMITIR_SECRETARIA'"
    Escribir-Resultado "B8: quedan la Resolucion y el formato firmados por el Decano y el historial trae REMITIR_SECRETARIA con la observacion (formato $formatoDecanoDev, resoluciones $resolucionesRemitida, fila $filaRemision)" ($formatoDecanoDev -and ($resolucionesRemitida -eq "1") -and ($filaRemision -eq "REMITIR_SECRETARIA|Revisar el considerando T11"))
    $descarga = Join-Path ([System.IO.Path]::GetTempPath()) ("t11_" + (Nuevo-Sufijo) + ".pdf"); $archivos += $descarga
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $estD.Token
    $vistaEst = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    $codigoEst = Descargar -Ruta "solicitudes-academicas/$solDev/resolucion" -Token $estD.Token -Destino $descarga
    Escribir-Resultado "B8: el estudiante ve En tramite en EN_REVISION_CONSEJO y no puede descargar la Resolucion (obtuvo $($vistaEst.solicitud.etiqueta), $($vistaEst.solicitud.etapaCodigo), descarga $codigoEst)" (($vistaEst.solicitud.etapaCodigo -eq "EN_REVISION_CONSEJO") -and ($vistaEst.solicitud.etiqueta -like "En tr*mite") -and ($codigoEst -ne 200))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $decano.Token
    Escribir-Resultado "B8: el Decano ve la solicitud como Respondida (obtuvo $($r.Status), $((Leer-Json $r).solicitud.etiqueta))" (($r.Status -eq 200) -and ((Leer-Json $r).solicitud.etiqueta -eq "Respondida"))
    $r = Remitir-Secretaria $solDev $tokenAcademico
    Escribir-Resultado "B8: no se remite dos veces a la Secretaria: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4"))

    $estN = Nuevo-EstudianteConsejo -Token $tokenRoot -Programa $programa.uuidProgramaAcademico -Sufijo $sufijo -Letra "n" -Digito "9"
    $usernames += $estN.Username; $codigos += $estN.Codigo
    $radN = Radicar-Cancelacion -Estudiante $estN -Sufijo $sufijo
    $solN = $radN.Sol; $solicitudes += $solN; $archivos += $radN.Formato
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solN/funcionario/remitir-consejo" -Token $tokenAcademico -Cuerpo (Remision-De $radN.Fila $sitConsejo)
    $espejoN = Espejo-De $solN
    Agregar-AOrden $espejoN $orden
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/consejo/$espejoN/decision" -Token $tokenRoot -Cuerpo @{ decisiones = @(@{ asignaturaSolicitudUuid = $radN.Fila; aprobada = $false }); consecutivoFiet = "T11N-$sufijo"; encargadoUuid = $academico }
    $rs = Remitir-Secretaria $solN $tokenAcademico
    Escribir-Resultado "B8: con la solicitud no aprobada por el Consejo queda RESOLUCION_PROYECTADA_NO_APROBADA (decision $($r.Status), remision $($rs.Status), etapa $(Etapa-De $solN)) $(if ($r.Status -ne 200) { $r.Body })" (($r.Status -eq 200) -and ($rs.Status -eq 200) -and ((Etapa-De $solN) -eq "RESOLUCION_PROYECTADA_NO_APROBADA"))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $tokenAcademico
    $enBandejaEncargada = @(@(Bandeja-De $tokenAcademico) | Where-Object { $_.uuidSolicitudAcademica -eq $solDev }).Count
    Escribir-Resultado "B9: remitida a la Secretaria, la encargada (Funcionaria del proceso) solo la consulta y la ve En Consejo (obtuvo $($r.Status), soloConsulta $((Leer-Json $r).solicitud.soloConsulta), bandeja $enBandejaEncargada)" (($r.Status -eq 200) -and ((Leer-Json $r).solicitud.soloConsulta -eq $true) -and ($enBandejaEncargada -eq 1))
    $resolucionDev = Nuevo-Pdf "resolucion firmada B9"; $archivos += $resolucionDev
    $tipoFormatoDev = Ejecutar-Sql "select t.uuidTipoAnexoAcademico from TIPO_ANEXO_ACADEMICO t where t.TipoSolicitudAcademica_uuid = '$tipoCa' and t.nombre = 'Formato firmado por el Decano'"
    $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$resolucionDev;type=application/pdf") -Ruta "solicitudes-academicas/$solDev/resolucion" -Token $tokenAcademico
    $r2 = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solDev/funcionario/responder" -Token $tokenAcademico -Cuerpo (Respuesta-Final $radDev.Fila $sitConsejo $null)
    $resolucionesDev = Ejecutar-Sql "select count(*) from RESOLUCION_ACADEMICA where SolicitudAcademica_uuid = '$solDev'"
    Escribir-Resultado "B9: tras remitir la encargada no cambia la Resolucion ni envia la respuesta (obtuvo $($r1.Status) y $($r2.Status), resoluciones $resolucionesDev, etapa $(Etapa-De $solDev))" (($r1.Status -ne 200) -and ($r2.Status -ne 200) -and ($resolucionesDev -eq "1") -and ((Etapa-De $solDev) -eq "RESOLUCION_PROYECTADA_APROBADA"))

    $r = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/secretaria" -Token $secretaria.Token
    $filasSec = @((Leer-Json $r) | Where-Object { ($_.uuidSolicitudAcademica -eq $solDev) -or ($_.uuidSolicitudAcademica -eq $solN) })
    $etiquetasSec = @($filasSec | ForEach-Object { $_.etiqueta } | Select-Object -Unique)
    Escribir-Resultado "B9: la Secretaria ve en su bandeja las dos solicitudes con Pendiente Notificar (obtuvo $($r.Status), $($filasSec.Count) filas, $($etiquetasSec -join ','))" (($r.Status -eq 200) -and ($filasSec.Count -eq 2) -and ($etiquetasSec.Count -eq 1) -and ($etiquetasSec[0] -eq "Pendiente Notificar"))
    $filasSec2 = @(@(Bandeja-Secretaria $secretaria2.Token) | Where-Object { $_.uuidSolicitudAcademica -eq $solDev }).Count
    Escribir-Resultado "B9: otra usuaria con el rol de Secretaria tambien la ve (obtuvo $filasSec2)" ($filasSec2 -eq 1)
    $estadosBandeja = @()
    foreach ($token in @($tokenAcademico, $decano.Token, $estD.Token, $tokenRoot, $funcionarioJulian.Token)) { $estadosBandeja += (Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/secretaria" -Token $token).Status }
    $sinToken = (Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/secretaria").Status
    Escribir-Resultado "B9: la bandeja de la Secretaria es 403 para los demas roles y 401 sin token (obtuvo $($estadosBandeja -join ',') y $sinToken)" ((@($estadosBandeja | Where-Object { $_ -ne 403 }).Count -eq 0) -and ($sinToken -eq 401))

    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $secretaria.Token
    $vistaSec = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    Escribir-Resultado "B9: la Secretaria abre el detalle con la Resolucion y el formato firmados, el bloque del Consejo y solo ENVIAR_RESPUESTA (obtuvo $($r.Status), $($vistaSec.solicitud.etiqueta), acciones $(@($vistaSec.solicitud.accionesDisponibles) -join ','), acta $($vistaSec.consejo.numeroActa))" (($r.Status -eq 200) -and ($vistaSec.solicitud.etiqueta -eq "Pendiente Notificar") -and (@($vistaSec.solicitud.accionesDisponibles) -join ',' -eq "ENVIAR_RESPUESTA") -and $vistaSec.solicitud.tieneResolucion -and $vistaSec.solicitud.formatoFirmadoDecanoUuid -and $vistaSec.consejo)
    $codigo = Descargar -Ruta "solicitudes-academicas/$solDev/resolucion" -Token $secretaria.Token -Destino $descarga
    $rh = Invoke-Api -Metodo GET -Ruta "solicitudes-academicas/$solDev/historial" -Token $secretaria.Token
    Escribir-Resultado "B9: la Secretaria descarga la Resolucion firmada y ve el historial (obtuvo $codigo y $($rh.Status))" (($codigo -eq 200) -and ($rh.Status -eq 200))
    $rc = Invoke-Api -Metodo POST -Ruta "solicitudes-academicas/$solDev/formato/compuesto" -Token $secretaria.Token -Cuerpo @{}
    Escribir-Resultado "B9: la Secretaria descarga el formato con la decision para la firma del Decano (obtuvo $($rc.Status))" ($rc.Status -eq 200)
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $secretaria2.Token
    Escribir-Resultado "B9: la otra Secretaria tambien abre el detalle (obtuvo $($r.Status))" ($r.Status -eq 200)
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$sol" -Token $secretaria.Token
    $etapaSol = Etapa-De $sol
    $atendida = @("APROBADA", "RECHAZADA", "RESOLUCION_PROYECTADA_APROBADA", "RESOLUCION_PROYECTADA_NO_APROBADA") -contains $etapaSol
    Escribir-Resultado "B9: la Secretaria solo ve las solicitudes que atiende: codigo 3 fuera de su etapa, 200 si ya paso por ella (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $etapaSol)" ($(if ($atendida) { $r.Status -eq 200 } else { ($r.Status -ne 200) -and ((Codigo-Error $r) -eq "3") }))

    $situacionesCancelarDev = @(Ejecutar-Sql "select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where ambito = 'CANCELACION' order by codigo")
    $respuestaDev = Respuesta-Final $radDev.Fila $sitConsejo $situacionesCancelarDev[0]
    $conAjustesDev = Respuesta-Final $radDev.Fila $sitConsejo $situacionesCancelarDev[0]
    $conAjustesDev.ajustes = @(@{ asignaturaSolicitudUuid = $radDev.Fila; situacionMatriculaUuid = $sitConsejo; situacionCancelarUuid = $situacionesCancelarDev[0]; situacionNuevaMatriculaUuid = $sitConsejo })
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solDev/funcionario/responder" -Token $secretaria.Token -Cuerpo $conAjustesDev
    Escribir-Resultado "B9: la Secretaria no envia situaciones al responder: codigo 4 (obtuvo $($r.Status) codigo $(Codigo-Error $r), etapa $(Etapa-De $solDev))" (($r.Status -ne 200) -and ((Codigo-Error $r) -eq "4") -and ((Etapa-De $solDev) -eq "RESOLUCION_PROYECTADA_APROBADA"))
    $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$resolucionDev;type=application/pdf") -Ruta "solicitudes-academicas/$solDev/resolucion" -Token $secretaria.Token
    $r2 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$($radDev.Formato);type=application/pdf", "-F", "tipoAnexo=$tipoFormatoDev") -Ruta "solicitudes-academicas/$solDev/anexos" -Token $secretaria.Token
    $subidaDev = Ejecutar-Sql "select FuncionarioAcademico_uuid from RESOLUCION_ACADEMICA where SolicitudAcademica_uuid = '$solDev'"
    Escribir-Resultado "B9: la Secretaria ya no adjunta la Resolucion ni el formato; la Resolucion es la que subio la encargada (obtuvo $($r1.Status) y $($r2.Status), subida por $(if ($subidaDev -eq $academico) { 'la encargada' } else { $subidaDev }))" (($r1.Status -ne 200) -and ($r2.Status -ne 200) -and ($subidaDev -eq $academico))
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solDev/funcionario/responder" -Token $secretaria.Token -Cuerpo $respuestaDev
    $respuestaDevJulian = Ejecutar-Sql "select uuidRespuesta from respuestas where uuidSolicitud = '$espejoDev2'"
    if ($respuestaDevJulian) { $respuestasCreadas += $respuestaDevJulian }
    $cierreDev = Ejecutar-Sql "select concat(s.estado, '|', (coalesce(r.urlRespuesta, '') like '%respuestas/%')) from solicitudes s join respuestas r on r.uuidSolicitud = s.uuidSolicitud where s.uuidSolicitud = '$espejoDev2'"
    $usuarioRespuesta = Ejecutar-Sql "select Usuario_uuid from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid = '$solDev' and accion = 'ENVIAR_RESPUESTA'"
    Escribir-Resultado "B9: la Secretaria envia la respuesta, la solicitud queda APROBADA, la espejo RESPONDIDA con la Resolucion y el historial la nombra (obtuvo $($r.Status), etapa $(Etapa-De $solDev), espejo $cierreDev, historial $($usuarioRespuesta -eq $secretaria.Uuid)) $(if ($r.Status -ne 200) { $r.Body })" (($r.Status -eq 200) -and ((Etapa-De $solDev) -eq "APROBADA") -and ($cierreDev -eq "RESPONDIDA|1") -and ($usuarioRespuesta -eq $secretaria.Uuid))
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev/funcionario/notificacion" -Token $secretaria.Token
    $panel = if ($r.Status -eq 200) { Leer-Json $r } else { $null }
    $r2 = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev/funcionario/notificacion" -Token $secretaria2.Token
    $r3 = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev/funcionario/notificacion" -Token $tokenAcademico
    Escribir-Resultado "B9: el panel de la notificacion es de las Secretarias y no de la encargada (obtuvo $($r.Status) $($panel.estado), $($r2.Status), encargada $($r3.Status) codigo $(Codigo-Error $r3))" (($r.Status -eq 200) -and ($panel.estado -eq "PROGRAMADA") -and ($r2.Status -eq 200) -and ($r3.Status -ne 200) -and ((Codigo-Error $r3) -eq "3"))
    $nuevaFecha = ([System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, "SA Pacific Standard Time")).AddHours(3).ToString("yyyy-MM-ddTHH:mm:ss")
    $r = Invoke-Api -Metodo PUT -Ruta "cancelaciones-asignatura/$solDev/funcionario/notificacion" -Token $secretaria2.Token -Cuerpo @{ fechaProgramada = $nuevaFecha; numeroResolucion = "T11-9"; anioResolucion = (Get-Date).Year; decision = "aprueba la" }
    $numeroGuardado = Ejecutar-Sql "select numeroResolucion from NOTIFICACION_RESOLUCION where SolicitudAcademica_uuid = '$solDev'"
    Escribir-Resultado "B9: la Secretaria reprograma la comunicacion (obtuvo $($r.Status), numero $numeroGuardado) $(if ($r.Status -ne 200) { $r.Body })" (($r.Status -eq 200) -and ($numeroGuardado -like "*T11-9"))
    $filaCerrada = @(@(Bandeja-Secretaria $secretaria.Token) | Where-Object { $_.uuidSolicitudAcademica -eq $solDev })
    $r = Invoke-Api -Metodo GET -Ruta "cancelaciones-asignatura/$solDev" -Token $secretaria.Token
    Escribir-Resultado "B9: la respondida sigue en la bandeja y el detalle de la Secretaria (obtuvo $($filaCerrada.Count) $($filaCerrada.etapaCodigo), detalle $($r.Status))" (($filaCerrada.Count -eq 1) -and ($filaCerrada[0].etapaCodigo -eq "APROBADA") -and ($r.Status -eq 200))

    $resolucionN = Nuevo-Pdf "resolucion no aprobada B9"; $archivos += $resolucionN
    $r1 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$resolucionN;type=application/pdf") -Ruta "solicitudes-academicas/$solN/resolucion" -Token $secretaria2.Token
    $r2 = Ejecutar-Curl -Argumentos @("-F", "archivo=@$($radN.Formato);type=application/pdf", "-F", "tipoAnexo=$tipoFormatoDev") -Ruta "solicitudes-academicas/$solN/anexos" -Token $secretaria2.Token
    $ahoraN = [System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, "SA Pacific Standard Time")
    $respuestaN = @{ observacion = "El Consejo no aprueba la cancelacion T11"; mensaje = "Acerquese a la Decanatura T11"; enviarMensaje = $true
        programacion = @{ fechaProgramada = $ahoraN.AddHours(2).ToString("yyyy-MM-ddTHH:mm:ss"); numeroResolucion = "T11-N"; anioResolucion = $ahoraN.Year; decision = "niega la" } }
    $r = Invoke-Api -Metodo POST -Ruta "cancelaciones-asignatura/$solN/funcionario/responder" -Token $secretaria2.Token -Cuerpo $respuestaN
    $respuestaNJulian = Ejecutar-Sql "select uuidRespuesta from respuestas where uuidSolicitud = '$espejoN'"
    if ($respuestaNJulian) { $respuestasCreadas += $respuestaNJulian }
    Escribir-Resultado "B9: en la no aprobada la Secretaria solo notifica y la solicitud queda RECHAZADA (subidas rechazadas $($r1.Status) y $($r2.Status), obtuvo $($r.Status), etapa $(Etapa-De $solN)) $(if ($r.Status -ne 200) { $r.Body })" (($r1.Status -ne 200) -and ($r2.Status -ne 200) -and ($r.Status -eq 200) -and ((Etapa-De $solN) -eq "RECHAZADA"))
}
finally {
    if ($responsableCa) {
        $r = Invoke-Api -Metodo PUT -Ruta "catalogos-academicos/tipos-solicitud/$tipoCa/funcionario" -Token $tokenRoot -Cuerpo @{ funcionarioUuid = $responsableCa }
        if ($r.Status -ne 200) { Write-Host "No se pudo restaurar el responsable: $($r.Status) $($r.Body)" }
    } else {
        Ejecutar-Sql "update TIPO_SOLICITUD_ACADEMICA set FuncionarioAcademico_uuid = null where uuidTipoSolicitudAcademica = '$tipoCa'" | Out-Null
    }
    $actual = Ejecutar-Sql "select coalesce(FuncionarioAcademico_uuid, '') from TIPO_SOLICITUD_ACADEMICA where uuidTipoSolicitudAcademica = '$tipoCa'"
    Escribir-Resultado "Cancelacion de Asignatura quedo con su responsable original" ($actual -eq $responsableCa)

    $sol = Lista-Sql $solicitudes
    $espejos = @()
    if ($sol) { $espejos = @(Ejecutar-Sql "select Solicitud_uuid from REMISION_CONSEJO where SolicitudAcademica_uuid in ($sol)") }
    $esp = Lista-Sql $espejos
    $tip = Lista-Sql $tiposCreados
    $informaciones = @()
    if ($esp) { $informaciones = @(Ejecutar-Sql "select uuidInformacionSolicitante from solicitudes where uuidSolicitud in ($esp)") }
    $inf = Lista-Sql $informaciones
    $sentencias = @()
    if ($sol) {
        $sentencias += "delete from REMISION_CONSEJO where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from NOTIFICACION_RESOLUCION where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from RESOLUCION_ACADEMICA where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from ANEXO_ACADEMICO where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from SOLICITUD_CANCELACION_ASIGNATURA where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid in ($sol)"
        $sentencias += "delete from SOLICITUD_ACADEMICA where uuidSolicitudAcademica in ($sol)"
    }
    if ($esp) {
        $sentencias += "delete from anexos where uuidSolicitud in ($esp)"
        $sentencias += "delete from respuestas where uuidSolicitud in ($esp)"
        $sentencias += "delete from solicitudes where uuidSolicitud in ($esp)"
    }
    if ($orden) { $sentencias += "delete from ordenesDelDia where uuidOrdenDelDia = '$orden'" }
    if ($inf) { $sentencias += "delete from informacionSolicitantes where uuidInformacionSolicitante in ($inf)" }
    if ($tip) {
        $sentencias += "delete from TIPO_SOLICITUD_CONSEJO where TipoSolicitud_uuid in ($tip)"
        $sentencias += "delete from tiposAnexos where uuidTipoSolicitud in ($tip)"
        $sentencias += "delete from tiposSolicitudes where uuidTipoSolicitud in ($tip)"
    }
    $nombresSql = Lista-Sql $usernames
    $usu = if ($nombresSql) { Lista-Sql @(Ejecutar-Sql "select uuidUsuario from usuarios where username in ($nombresSql)") } else { "" }
    $correosPrueba = Sentencia-CorreosPrueba $inicio $sol $usu
    if ($correosPrueba) { $sentencias = @($correosPrueba) + $sentencias }
    if ($sentencias.Count -gt 0) { Ejecutar-Sql ("start transaction; " + ($sentencias -join "; ") + "; commit;") | Out-Null }
    $usuariosBorrados = Limpiar-DatosPrueba -Desde $inicio -Usernames $usernames -CodigosAsignatura $codigos

    foreach ($uuid in @($solicitudes + $espejos)) {
        if (-not $uuid) { continue }
        $carpeta = Join-Path $Global:CarpetaAnexos $uuid
        if (Test-Path $carpeta) { Remove-Item -LiteralPath $carpeta -Recurse -Force }
    }
    foreach ($respuestaCreada in @(@($uuidRespuesta) + $respuestasCreadas | Where-Object { $_ } | Select-Object -Unique)) {
        $carpetaRespuesta = Join-Path $Global:CarpetaRespuestas $respuestaCreada
        if (Test-Path $carpetaRespuesta) { Remove-Item -LiteralPath $carpetaRespuesta -Recurse -Force }
    }
    if (-not $habiaRespuestas -and (Test-Path $Global:CarpetaRespuestas) -and (@(Get-ChildItem $Global:CarpetaRespuestas -Force).Count -eq 0)) {
        Remove-Item -LiteralPath $Global:CarpetaRespuestas -Force
    }
    if (-not $habiaAnexos -and (Test-Path $Global:CarpetaAnexos) -and (@(Get-ChildItem $Global:CarpetaAnexos -Force).Count -eq 0)) {
        Remove-Item -LiteralPath $Global:CarpetaAnexos -Force
    }
    foreach ($archivo in $archivos) { if (Test-Path $archivo) { Remove-Item -LiteralPath $archivo -Force } }

    $restos = 0
    if ($sol) { $restos += [int](Ejecutar-Sql "select count(*) from SOLICITUD_ACADEMICA where uuidSolicitudAcademica in ($sol)") }
    if ($esp) { $restos += [int](Ejecutar-Sql "select count(*) from solicitudes where uuidSolicitud in ($esp)") }
    if ($tip) { $restos += [int](Ejecutar-Sql "select count(*) from tiposSolicitudes where uuidTipoSolicitud in ($tip)") }
    if ($orden) { $restos += [int](Ejecutar-Sql "select count(*) from ordenesDelDia where uuidOrdenDelDia = '$orden'") }
    if ($esp) { $restos += [int](Ejecutar-Sql "select count(*) from respuestas where uuidSolicitud in ($esp)") }
    $restos += [int](Ejecutar-Sql "select count(*) from TIPO_SOLICITUD_CONSEJO") - $enlacesPrevios
    $carpetas = @(@($solicitudes + $espejos) | Where-Object { $_ -and (Test-Path (Join-Path $Global:CarpetaAnexos $_)) }).Count
    Escribir-Resultado "no quedaron solicitudes, espejos, tipos, enlaces ni carpetas de prueba (filas $restos, carpetas $carpetas, usuarios borrados $usuariosBorrados)" (($restos -eq 0) -and ($carpetas -eq 0) -and ($usuariosBorrados -eq $usernames.Count))
}
