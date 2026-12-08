package br.ufpi.normahub.notificacoes.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import br.ufpi.normahub.notificacoes.enums.StatusNotificacao;
import jakarta.persistence.*;

@Entity
@Table(name = "notificacoes")
public class Notificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long unidadeId;

    @Column(nullable = false)
    private Long proprietarioId;

    @Column(nullable = false, length = 150)
    private String tipoInfracao;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descricao;

    @Column(nullable = false)
    private LocalDate dataOcorrencia;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataRegistro;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusNotificacao status;

    @Version
    private Long versao;

    public Notificacao() {
    }

    public Notificacao(Long unidadeId, Long proprietarioId,
                       String tipoInfracao, String descricao,
                       LocalDate dataOcorrencia) {
        this.unidadeId = unidadeId;
        this.proprietarioId = proprietarioId;
        this.tipoInfracao = tipoInfracao;
        this.descricao = descricao;
        this.dataOcorrencia = dataOcorrencia;
        this.dataRegistro = LocalDateTime.now();
        this.status = StatusNotificacao.PENDENTE;
    }

    @PrePersist
    public void antesDePersistir() {
        if (dataRegistro == null) {
            dataRegistro = LocalDateTime.now();
        }
        if (status == null) {
            status = StatusNotificacao.PENDENTE;
        }
    }

    public Long getId() {
        return id;
    }

    public Long getUnidadeId() {
        return unidadeId;
    }

    public Long getProprietarioId() {
        return proprietarioId;
    }

    public String getTipoInfracao() {
        return tipoInfracao;
    }

    public String getDescricao() {
        return descricao;
    }

    public LocalDate getDataOcorrencia() {
        return dataOcorrencia;
    }

    public LocalDateTime getDataRegistro() {
        return dataRegistro;
    }

    public StatusNotificacao getStatus() {
        return status;
    }

    public Long getVersao() {
        return versao;
    }

    public void setUnidadeId(Long unidadeId) {
        this.unidadeId = unidadeId;
    }

    public void setProprietarioId(Long proprietarioId) {
        this.proprietarioId = proprietarioId;
    }

    public void setTipoInfracao(String tipoInfracao) {
        this.tipoInfracao = tipoInfracao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public void setDataOcorrencia(LocalDate dataOcorrencia) {
        this.dataOcorrencia = dataOcorrencia;
    }

    public void setDataRegistro(LocalDateTime dataRegistro) {
        this.dataRegistro = dataRegistro;
    }

    public void setStatus(StatusNotificacao status) {
        this.status = status;
    }
}