package com.unicauca.cfiet.solicitudes.infraestructura.input.controladorCancelacionesAsignatura.DTOPeticion;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class EncargadoConsejoDTOPeticion {
    @NotBlank(message = "El encargado es obligatorio")
    @Size(max = 100, message = "El encargado no puede exceder los 100 caracteres")
    private String encargadoUuid;
}
