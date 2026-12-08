package br.ufpi.normahub.notificacoes.dto;

import java.time.LocalDateTime;
import br.ufpi.normahub.notificacoes.enums.StatusContestacao;

public record ContestacaoResponseDTO(
    Long id,
    String texto,
    LocalDateTime dataEnvio,
    StatusContestacao status,
    String justificativa,
    LocalDateTime dataAnalise
) {}