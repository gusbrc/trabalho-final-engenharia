package br.ufpi.normahub.notificacoes.dto;

import java.time.LocalDate;
import jakarta.validation.constraints.*;

public record CriarNotificacaoDTO(

    @NotNull(message = "A unidade e obrigatoria.")
    @Positive
    Long unidadeId,

    @NotBlank(message = "O tipo de infracao e obrigatorio.")
    @Size(max = 150)
    String tipoInfracao,

    @NotBlank(message = "A descricao e obrigatoria.")
    @Size(max = 10000)
    String descricao,

    @NotNull(message = "A data da ocorrencia e obrigatoria.")
    @PastOrPresent
    LocalDate dataOcorrencia

) {}