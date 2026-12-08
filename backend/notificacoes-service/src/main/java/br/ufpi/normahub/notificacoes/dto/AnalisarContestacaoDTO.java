package br.ufpi.normahub.notificacoes.dto;

import jakarta.validation.constraints.*;
import br.ufpi.normahub.notificacoes.enums.StatusContestacao;

public record AnalisarContestacaoDTO(

    @NotNull(message = "A decisao e obrigatoria.")
    StatusContestacao decisao,

    @Size(max = 10000)
    String justificativa

) {}