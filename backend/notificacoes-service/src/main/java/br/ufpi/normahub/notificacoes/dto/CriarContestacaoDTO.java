package br.ufpi.normahub.notificacoes.dto;

import jakarta.validation.constraints.*;

public record CriarContestacaoDTO(

    @NotBlank(message = "O texto da contestacao e obrigatorio.")
    @Size(max = 10000)
    String texto

) {}