package br.ufpi.normahub.usuarios.dto;

import jakarta.validation.constraints.*;

public record LoginRequestDTO(

    @NotBlank(message = "O e-mail e obrigatorio.")
    @Email(message = "E-mail invalido.")
    @Size(max = 160)
    String email,

    @NotBlank(message = "A senha e obrigatoria.")
    @Size(max = 100)
    String senha

) {}
