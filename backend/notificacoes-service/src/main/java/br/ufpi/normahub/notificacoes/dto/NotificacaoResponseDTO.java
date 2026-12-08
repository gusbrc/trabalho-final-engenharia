package br.ufpi.normahub.notificacoes.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import br.ufpi.normahub.notificacoes.enums.StatusNotificacao;

public record NotificacaoResponseDTO(
    Long id,
    Long unidadeId,
    Long proprietarioId,
    String tipoInfracao,
    String descricao,
    LocalDate dataOcorrencia,
    LocalDateTime dataRegistro,
    StatusNotificacao status,
    boolean contestavel,
    boolean contestacaoAberta,
    ContestacaoResponseDTO contestacao
) {}