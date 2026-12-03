. "$PSScriptRoot\comun.ps1"

$Global:CarpetaBackend = (Resolve-Path "$PSScriptRoot\..").Path
$Global:Ruta = "dashboard-decano/estadisticas"
$Global:Desde = "2001-03-01"
$Global:Hasta = "2001-03-31"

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

function Consulta {
    param([string]$Desde = $Global:Desde, [string]$Hasta = $Global:Hasta, [string]$Programa, [string]$Proceso)
    $partes = @()
    if ($Desde) { $partes += "fechaInicio=$Desde" }
    if ($Hasta) { $partes += "fechaFin=$Hasta" }
    if ($Programa) { $partes += "uuidProgramaAcademico=$Programa" }
    if ($Proceso) { $partes += "proceso=$Proceso" }
    return $Global:Ruta + "?" + ($partes -join "&")
}

function Estadisticas {
    param([string]$Token, [string]$Desde = $Global:Desde, [string]$Hasta = $Global:Hasta, [string]$Programa, [string]$Proceso)
    $r = Invoke-Api -Metodo GET -Ruta (Consulta -Desde $Desde -Hasta $Hasta -Programa $Programa -Proceso $Proceso) -Token $Token
    if ($r.Status -ne 200) { throw "Las estadisticas respondieron $($r.Status): $($r.Body)" }
    return (Leer-Json $r)
}

function Fila-Programa {
    param($Lista, [string]$Sigla)
    return @($Lista | Where-Object { $_.sigla -eq $Sigla })[0]
}

function Nuevo-Estudiante {
    param([string]$Token, $Programa, [int]$Materias)
    $s = Nuevo-Sufijo
    $asignaturas = @()
    for ($i = 1; $i -le $Materias; $i++) {
        $asignatura = Crear-AsignaturaPrueba -Token $Token -UuidPrograma $Programa.uuidProgramaAcademico -Nombre "Materia T12 $i $s"
        $script:codigos += $asignatura.codigoAsignatura
        $asignaturas += $asignatura.codigoAsignatura
    }
    $cuerpo = @{
        nombres = "Tablero"; apellidos = "Prueba $s"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "7$s"
        telefono = "+573000000000"; correoElectronico = "t12$s@unicauca.edu.co"; username = "t12e$s"; password = "Clave12345"
        codigoEstudiantil = "D$s"; uuidProgramaAcademico = $Programa.uuidProgramaAcademico; semestre = "4"
        asignaturas = @($asignaturas | ForEach-Object { @{ codigoAsignatura = $_; grupo = "A" } })
    }
    $r = Invoke-Api -Metodo POST -Ruta "estudiantes" -Token $Token -Cuerpo $cuerpo
    if ($r.Status -ne 200) { throw "No se pudo crear el estudiante ($($r.Status)): $($r.Body)" }
    $uuid = (Leer-Json $r).uuidUsuario
    $script:usuarios += $uuid
    $matriculadas = @{}
    foreach ($codigo in $asignaturas) {
        $matriculadas[$codigo] = Ejecutar-Sql ("select m.uuidAsignaturaMatriculada from ASIGNATURA_MATRICULADA m join ASIGNATURA a on a.uuidAsignatura = m.Asignatura_uuid " +
            "where m.Estudiante_uuid = '$uuid' and a.codigoAsignatura = '$codigo'")
    }
    return [pscustomobject]@{ Uuid = $uuid; Codigos = $asignaturas; Matriculadas = $matriculadas; Token = Iniciar-Sesion -Usuario "t12e$s" -Clave "Clave12345" }
}

function Nuevo-Funcionario {
    param([string]$Token)
    $s = Nuevo-Sufijo
    $cuerpo = @{
        nombres = "Consulta"; apellidos = "Prueba $s"; tipoDocumento = $Global:CedulaCiudadania; numeroDocumento = "4$s"
        telefono = "+573000000000"; correoElectronico = "t12f$s@unicauca.edu.co"; username = "t12f$s"; password = "Clave12345"; cargo = "T12 $s"
    }
    $r = Invoke-Api -Metodo POST -Ruta "funcionarios-academicos" -Token $Token -Cuerpo $cuerpo
    if ($r.Status -ne 200) { throw "No se pudo crear el funcionario academico ($($r.Status)): $($r.Body)" }
    $uuid = (Leer-Json $r).uuidUsuario
    $script:usuarios += $uuid
    return [pscustomobject]@{ Uuid = $uuid; Token = Iniciar-Sesion -Usuario "t12f$s" -Clave "Clave12345" }
}

function Insertar-Solicitud {
    param($Estudiante, [string]$Tipo, [string]$Etapa, [string]$Creacion, [string[]]$Acciones)
    $uuid = [guid]::NewGuid().ToString()
    $script:numero++
    $radicado = "T12-$($script:lote)-$($script:numero)"
    $sentencias = @("insert into SOLICITUD_ACADEMICA (uuidSolicitudAcademica, radicado, Estudiante_uuid, TipoSolicitudAcademica_uuid, Etapa_uuid, fechaCreacion) " +
        "values ('$uuid', '$radicado', '$($Estudiante.Uuid)', '$($script:tipos[$Tipo])', (select uuidEtapa from ETAPA_SOLICITUD_ACADEMICA where codigo = '$Etapa' limit 1), '$Creacion')")
    foreach ($accion in $Acciones) {
        $partes = $accion -split "@"
        $sentencias += ("insert into HISTORIAL_SOLICITUD_ACADEMICA (uuidHistorial, accion, fecha, SolicitudAcademica_uuid, Usuario_uuid) " +
            "values ('$([guid]::NewGuid())', '$($partes[0])', '$($partes[1])', '$uuid', '$($Estudiante.Uuid)')")
    }
    Ejecutar-Sql (($sentencias -join "; ") + ";") | Out-Null
    $script:solicitudes += $uuid
    return $uuid
}

function Insertar-Asignatura {
    param([string]$Solicitud, $Estudiante, [string]$Codigo, [string]$Aprobada, [string]$Situacion)
    $situacionSql = if ($Situacion) { "(select uuidSituacionAcademica from SITUACION_ACADEMICA_ASIGNATURA where codigo = '$Situacion' limit 1)" } else { "null" }
    Ejecutar-Sql ("insert into ASIGNATURA_SOLICITUD_ACADEMICA (uuidAsignaturaSolicitud, SolicitudAcademica_uuid, AsignaturaMatriculada_uuid, aprobadaPorDecano, SituacionMatricula_uuid) " +
        "values ('$([guid]::NewGuid())', '$Solicitud', '$($Estudiante.Matriculadas[$Codigo])', $Aprobada, $situacionSql)") | Out-Null
}

function Insertar-Remision {
    param([string]$Solicitud)
    Ejecutar-Sql ("set foreign_key_checks = 0; insert into REMISION_CONSEJO (SolicitudAcademica_uuid, fechaRemision, Solicitud_uuid) " +
        "values ('$Solicitud', '2001-03-20 10:00:00', 'espejo-t12-$([guid]::NewGuid())'); set foreign_key_checks = 1;") | Out-Null
}

$tokenRoot = Iniciar-Sesion -Usuario "rootfiet" -Clave "rootfiet1234"
$desdeCorrida = Inicio-Corrida
$fotoInicial = Foto-Base
$usuarios = @(); $codigos = @(); $solicitudes = @()
$numero = 0
$lote = Get-Random -Minimum 100000 -Maximum 999999

try {
    $ajenas = [int](Ejecutar-Sql "select count(*) from HISTORIAL_SOLICITUD_ACADEMICA where fecha >= '2001-02-01' and fecha < '2001-05-01'")
    if ($ajenas -ne 0) { Write-Host "FAIL hay historial con fechas de 2001; el script no corre para no mezclar datos ajenos"; exit 1 }

    $tipos = @{}
    foreach ($fila in @(Ejecutar-Sql "select uuidTipoSolicitudAcademica, nombre from TIPO_SOLICITUD_ACADEMICA")) {
        $partes = $fila -split "`t"
        if ($partes[1] -like "*Matr*") { $tipos["CM"] = $partes[0] } elseif ($partes[1] -like "*Asignatura*") { $tipos["CA"] = $partes[0] } else { $tipos["ES"] = $partes[0] }
    }
    $pis = Programa-PorSigla -Token $tokenRoot -Sigla "PIS"
    $piet = Programa-PorSigla -Token $tokenRoot -Sigla "PIET"
    $decano = Crear-UsuarioPrueba -Perfil "Decano" -TokenAdmin $tokenRoot -Prefijo "dect12"
    $usuarios += $decano.Uuid
    $fa = Nuevo-Funcionario -Token $tokenRoot
    $estA = Nuevo-Estudiante -Token $tokenRoot -Programa $pis -Materias 3
    $estB = Nuevo-Estudiante -Token $tokenRoot -Programa $piet -Materias 2

    $antes = Estadisticas -Token $decano.Token
    Escribir-Resultado "el rango de 2001 empieza sin radicadas (obtuvo $($antes.indicadores.radicadas))" ($antes.indicadores.radicadas -eq 0)

    $s1 = Insertar-Solicitud $estA "CM" "APROBADA" "2001-02-10 09:00:00" @("GENERAR_FORMATO@2001-02-10 09:00:00", "RADICAR@2001-03-05 10:00:00", "REMITIR_DECANO@2001-03-06 10:00:00", "APROBAR_DECANO@2001-03-07 10:00:00", "ENVIAR_RESPUESTA@2001-03-08 10:00:00")
    $s2 = Insertar-Solicitud $estB "CM" "RECHAZADA" "2001-03-31 23:00:00" @("RADICAR@2001-03-31 23:30:00", "RECHAZAR_FUNCIONARIO@2001-04-02 10:00:00")
    $s3 = Insertar-Solicitud $estA "CA" "PENDIENTE_FIRMA_ESTUDIANTE" "2001-03-10 09:00:00" @("GENERAR_FORMATO@2001-03-10 09:00:00")
    Insertar-Asignatura $s3 $estA $estA.Codigos[0] "1" "R2"
    $s4 = Insertar-Solicitud $estA "CA" "APROBADA" "2001-03-15 09:00:00" @("GENERAR_FORMATO@2001-03-15 09:00:00", "RADICAR@2001-03-15 10:00:00", "REMITIR_DECANO@2001-03-16 10:00:00", "APROBAR_DECANO@2001-03-17 10:00:00", "ENVIAR_RESPUESTA@2001-03-18 10:00:00")
    Insertar-Asignatura $s4 $estA $estA.Codigos[0] "1" "R2"
    Insertar-Asignatura $s4 $estA $estA.Codigos[1] "0" "R1"
    Insertar-Asignatura $s4 $estA $estA.Codigos[2] "1" $null
    $s5 = Insertar-Solicitud $estB "CA" "EN_REVISION_CONSEJO" "2001-03-20 09:00:00" @("RADICAR@2001-03-20 09:30:00", "REMITIR_CONSEJO@2001-03-20 10:00:00")
    Insertar-Asignatura $s5 $estB $estB.Codigos[0] "null" "R2"
    Insertar-Remision $s5
    $s6 = Insertar-Solicitud $estA "CA" "RADICADA" "2001-03-21 09:00:00" @("RADICAR@2001-03-21 09:30:00", "REMITIR_CONSEJO@2001-03-21 10:00:00", "DEVOLVER_CONSEJO@2001-03-22 10:00:00")
    Insertar-Asignatura $s6 $estA $estA.Codigos[1] "null" "R3"
    $s7 = Insertar-Solicitud $estA "ES" "EN_REVISION_DECANO" "2001-03-02 09:00:00" @("RADICAR@2001-03-02 09:30:00", "REMITIR_DECANO@2001-03-03 10:00:00")
    $s8 = Insertar-Solicitud $estA "CM" "APROBADA" "2001-03-31 09:00:00" @("RADICAR@2001-04-01 00:00:00")
    $s9 = Insertar-Solicitud $estA "CM" "APROBADA" "2001-02-28 09:00:00" @("RADICAR@2001-02-28 23:59:59")
    $s10 = Insertar-Solicitud $estB "CA" "APROBADA" "2001-03-22 09:00:00" @("RADICAR@2001-03-22 09:30:00", "REMITIR_CONSEJO@2001-03-22 10:00:00", "APROBAR_CONSEJO@2001-03-23 10:00:00", "REMITIR_SECRETARIA@2001-03-24 10:00:00", "ENVIAR_RESPUESTA@2001-03-25 10:00:00")
    Insertar-Asignatura $s10 $estB $estB.Codigos[0] "1" "R1R"
    Insertar-Asignatura $s10 $estB $estB.Codigos[1] "0" "R2"
    Insertar-Remision $s10

    $e = Estadisticas -Token $decano.Token
    $i = $e.indicadores
    Escribir-Resultado "radicadas cuenta 7: excluye la que esta en PENDIENTE_FIRMA_ESTUDIANTE y las radicadas fuera del rango (obtuvo $($i.radicadas))" ($i.radicadas -eq 7)
    Escribir-Resultado "cerradas 4 y aprobadas 3 (obtuvo $($i.cerradas) y $($i.aprobadas))" (($i.cerradas -eq 4) -and ($i.aprobadas -eq 3))
    Escribir-Resultado "tasa de aprobacion 75.0 (obtuvo $($i.tasaAprobacion))" ([double]$i.tasaAprobacion -eq 75.0)
    Escribir-Resultado "pendientes de decision suma la del Decano sin importar la fecha (antes $($antes.indicadores.pendientesDecision), despues $($i.pendientesDecision))" ($i.pendientesDecision -eq $antes.indicadores.pendientesDecision + 1)
    Escribir-Resultado "en el Consejo suma la remitida (antes $($antes.indicadores.enConsejo), despues $($i.enConsejo))" ($i.enConsejo -eq $antes.indicadores.enConsejo + 1)
    Escribir-Resultado "los cinco programas salen siempre (obtuvo $(@($e.porProgramaYProceso).Count), $(@($e.matriculaPorCienEstudiantes).Count), $(@($e.resultadoPorPrograma).Count))" ((@($e.porProgramaYProceso).Count -eq 5) -and (@($e.matriculaPorCienEstudiantes).Count -eq 5) -and (@($e.resultadoPorPrograma).Count -eq 5))

    $fPis = Fila-Programa $e.porProgramaYProceso "PIS"
    $fPiet = Fila-Programa $e.porProgramaYProceso "PIET"
    Escribir-Resultado "PIS: una creada antes del rango y radicada dentro cuenta; 1 matricula, 2 asignatura, 1 supletorio (obtuvo $($fPis.matricula), $($fPis.asignatura), $($fPis.supletorio))" (($fPis.matricula -eq 1) -and ($fPis.asignatura -eq 2) -and ($fPis.supletorio -eq 1))
    Escribir-Resultado "PIET: la radicada el dia de la fecha fin cuenta; 1 matricula, 2 asignatura (obtuvo $($fPiet.matricula), $($fPiet.asignatura), $($fPiet.supletorio))" (($fPiet.matricula -eq 1) -and ($fPiet.asignatura -eq 2) -and ($fPiet.supletorio -eq 0))
    $otros = @($e.porProgramaYProceso | Where-Object { $_.sigla -ne "PIS" -and $_.sigla -ne "PIET" } | Where-Object { $_.matricula + $_.asignatura + $_.supletorio -ne 0 })
    Escribir-Resultado "los otros programas salen en cero" ($otros.Count -eq 0)

    $rPis = Fila-Programa $e.resultadoPorPrograma "PIS"
    $rPiet = Fila-Programa $e.resultadoPorPrograma "PIET"
    Escribir-Resultado "aprobadas y no aprobadas por programa (PIS $($rPis.aprobadas)/$($rPis.noAprobadas), PIET $($rPiet.aprobadas)/$($rPiet.noAprobadas))" (($rPis.aprobadas -eq 2) -and ($rPis.noAprobadas -eq 0) -and ($rPiet.aprobadas -eq 1) -and ($rPiet.noAprobadas -eq 1))

    $estudiantesPis = [int](Ejecutar-Sql "select count(*) from ESTUDIANTE where ProgramaAcademico_uuid = '$($pis.uuidProgramaAcademico)'")
    $esperada = [math]::Round(100.0 / $estudiantesPis, 2, [MidpointRounding]::AwayFromZero)
    $mPis = Fila-Programa $e.matriculaPorCienEstudiantes "PIS"
    $mPiet = Fila-Programa $e.matriculaPorCienEstudiantes "PIET"
    Escribir-Resultado "matricula por cada 100 estudiantes en PIS: 1 aprobada entre $estudiantesPis estudiantes = $esperada (obtuvo $($mPis.cancelaciones), $($mPis.estudiantes), $($mPis.tasa))" (($mPis.cancelaciones -eq 1) -and ($mPis.estudiantes -eq $estudiantesPis) -and ([double]$mPis.tasa -eq $esperada))
    Escribir-Resultado "en PIET la cancelacion no aprobada no cuenta (obtuvo $($mPiet.cancelaciones), tasa $($mPiet.tasa))" (($mPiet.cancelaciones -eq 0) -and ([double]$mPiet.tasa -eq 0))

    $top = @($e.topAsignaturasCanceladas)
    $conteoTop = @{ $estA.Codigos[0] = 1; $estA.Codigos[1] = 2; $estA.Codigos[2] = 1; $estB.Codigos[0] = 2; $estB.Codigos[1] = 1 }
    $esperadoTop = @($conteoTop.GetEnumerator() | Sort-Object @{ Expression = { $_.Value }; Descending = $true }, @{ Expression = { $_.Key } } | ForEach-Object { "$($_.Key):$($_.Value)" }) -join ","
    $obtenidas = @($top | ForEach-Object { "$($_.codigoAsignatura):$($_.cantidad)" }) -join ","
    Escribir-Resultado "top 5 de solicitadas: cuenta todas las asignaturas pedidas sin importar la decision, sin la pendiente de firma (obtuvo $obtenidas)" ($obtenidas -eq $esperadoTop)
    Escribir-Resultado "cada asignatura del top trae nombre y sigla" ((@($top | Where-Object { -not $_.nombreAsignatura -or -not $_.sigla }).Count -eq 0) -and ($top.Count -gt 0))

    $situaciones = (@($e.situacionMatriculaCanceladas) | ForEach-Object { "$($_.codigo):$($_.cantidad)" }) -join ","
    Escribir-Resultado "situacion en la matricula de las canceladas ordenada por codigo (obtuvo $situaciones)" ($situaciones -eq "R1R:1,R2:1,SIN_SITUACION:1")

    $consejo = (@($e.consejoPorSituacion) | ForEach-Object { "$($_.codigo):$($_.aprobadas)/$($_.noAprobadas)/$($_.pendientes)" }) -join ","
    Escribir-Resultado "Consejo por situacion con aprobadas, no aprobadas y pendientes; la devuelta por el Secretario no aparece (obtuvo $consejo)" ($consejo -eq "R1R:1/0/0,R2:0/1/1")

    $p = Estadisticas -Token $decano.Token -Programa $piet.uuidProgramaAcademico
    Escribir-Resultado "filtro por programa PIET: 3 radicadas y solo su fila (obtuvo $($p.indicadores.radicadas), $(@($p.porProgramaYProceso).Count) filas)" (($p.indicadores.radicadas -eq 3) -and (@($p.porProgramaYProceso).Count -eq 1) -and (@($p.porProgramaYProceso)[0].sigla -eq "PIET"))
    Escribir-Resultado "filtro por programa PIET en el top y el Consejo (top $(@($p.topAsignaturasCanceladas).Count), consejo $(@($p.consejoPorSituacion).Count))" ((@($p.topAsignaturasCanceladas).Count -eq 2) -and (@($p.consejoPorSituacion).Count -eq 2))
    $m = Estadisticas -Token $decano.Token -Proceso "MATRICULA"
    Escribir-Resultado "filtro por proceso MATRICULA: 2 radicadas y sin listas de asignaturas (obtuvo $($m.indicadores.radicadas), top $(@($m.topAsignaturasCanceladas).Count), consejo $(@($m.consejoPorSituacion).Count), situaciones $(@($m.situacionMatriculaCanceladas).Count))" (($m.indicadores.radicadas -eq 2) -and (@($m.topAsignaturasCanceladas).Count -eq 0) -and (@($m.consejoPorSituacion).Count -eq 0) -and (@($m.situacionMatriculaCanceladas).Count -eq 0))
    $a = Estadisticas -Token $decano.Token -Proceso "asignatura"
    Escribir-Resultado "filtro por proceso ASIGNATURA: 4 radicadas y 2 situaciones del Consejo (obtuvo $($a.indicadores.radicadas), $(@($a.consejoPorSituacion).Count))" (($a.indicadores.radicadas -eq 4) -and (@($a.consejoPorSituacion).Count -eq 2))
    $sup = Estadisticas -Token $decano.Token -Proceso "SUPLETORIO"
    Escribir-Resultado "filtro por proceso SUPLETORIO: 1 radicada, sin cerradas y tasa nula (obtuvo $($sup.indicadores.radicadas), $($sup.indicadores.cerradas), $($sup.indicadores.tasaAprobacion))" (($sup.indicadores.radicadas -eq 1) -and ($sup.indicadores.cerradas -eq 0) -and ($null -eq $sup.indicadores.tasaAprobacion))
    $f = Estadisticas -Token $decano.Token -Hasta "2001-03-30"
    Escribir-Resultado "con fecha fin del 30 la del 31 a las 23:30 sale (obtuvo $($f.indicadores.radicadas))" ($f.indicadores.radicadas -eq 6)
    $d = Estadisticas -Token $decano.Token -Desde "2001-03-31" -Hasta "2001-03-31"
    Escribir-Resultado "un solo dia incluye todo ese dia (obtuvo $($d.indicadores.radicadas))" ($d.indicadores.radicadas -eq 1)
    $x = Estadisticas -Token $decano.Token -Desde "2001-02-28" -Hasta "2001-04-01"
    Escribir-Resultado "ampliando el rango entran las del 28 de febrero y el 1 de abril (obtuvo $($x.indicadores.radicadas))" ($x.indicadores.radicadas -eq 9)

    $estado = (Invoke-Api -Metodo GET -Ruta (Consulta)).Status
    Escribir-Resultado "sin token responde 401 (obtuvo $estado)" ($estado -eq 401)
    foreach ($ajeno in @(@{ Nombre = "Funcionario Academico"; Token = $fa.Token }, @{ Nombre = "Estudiante"; Token = $estA.Token }, @{ Nombre = "Secretario General"; Token = $tokenRoot })) {
        $estado = (Invoke-Api -Metodo GET -Ruta (Consulta) -Token $ajeno.Token).Status
        Escribir-Resultado "el $($ajeno.Nombre) recibe 403 (obtuvo $estado)" ($estado -eq 403)
    }
    $estado = (Invoke-Api -Metodo POST -Ruta (Consulta) -Token $decano.Token).Status
    Escribir-Resultado "otro metodo sobre la ruta se niega al Decano (obtuvo $estado)" ($estado -eq 403)

    foreach ($caso in @(
            @{ Nombre = "fechas invertidas"; Ruta = (Consulta -Desde "2001-03-31" -Hasta "2001-03-01"); Codigo = "4"; Texto = "*no puede ser posterior a la fecha final*" },
            @{ Nombre = "sin fecha fin"; Ruta = (Consulta -Hasta ""); Codigo = "4"; Texto = "*fecha inicial y la fecha final*" },
            @{ Nombre = "sin fechas"; Ruta = $Global:Ruta; Codigo = "4"; Texto = "*fecha inicial y la fecha final*" },
            @{ Nombre = "fecha mal escrita"; Ruta = (Consulta -Desde "01/03/2001"); Codigo = "6"; Texto = "*AAAA-MM-DD*" },
            @{ Nombre = "proceso fuera de la lista"; Ruta = (Consulta -Proceso "CONSEJO"); Codigo = "6"; Texto = "*MATRICULA, ASIGNATURA, SUPLETORIO*" },
            @{ Nombre = "programa inexistente"; Ruta = (Consulta -Programa ([guid]::NewGuid().ToString())); Codigo = "3"; Texto = "*Programa acad*" })) {
        $r = Invoke-Api -Metodo GET -Ruta $caso.Ruta -Token $decano.Token
        $mensaje = try { [string](Leer-Json $r).mensaje } catch { "" }
        Escribir-Resultado "$($caso.Nombre) se rechaza con codigo $($caso.Codigo) (obtuvo $($r.Status), $(Obtener-CodigoError $r): $mensaje)" (($r.Status -eq 500) -and ((Obtener-CodigoError $r) -eq $caso.Codigo) -and ($mensaje -like $caso.Texto))
    }
}
finally {
    $sol = Lista-Sql $solicitudes
    if ($sol) {
        $sentencias = @("delete from REMISION_CONSEJO where SolicitudAcademica_uuid in ($sol)",
            "delete from ASIGNATURA_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid in ($sol)",
            "delete from HISTORIAL_SOLICITUD_ACADEMICA where SolicitudAcademica_uuid in ($sol)",
            "delete from SOLICITUD_ACADEMICA where uuidSolicitudAcademica in ($sol)")
        Ejecutar-Sql ("start transaction; " + ($sentencias -join "; ") + "; commit;") | Out-Null
    }
    $quedan = Ejecutar-Sql "select count(*) from HISTORIAL_SOLICITUD_ACADEMICA where fecha >= '2001-02-01' and fecha < '2001-05-01'"
    Escribir-Resultado "no queda historial de prueba en 2001 (obtuvo $quedan)" ($quedan -eq "0")
    $usernames = @(Ejecutar-Sql ("select username from usuarios where uuidUsuario in (" + (Lista-Sql $usuarios) + ")"))
    Limpiar-DatosPrueba -Desde $desdeCorrida -Usernames $usernames -CodigosAsignatura $codigos | Out-Null
    $fotoFinal = Foto-Base
    Escribir-Resultado "la base quedo como estaba (antes: $fotoInicial; despues: $fotoFinal)" ($fotoFinal -eq $fotoInicial)
}
