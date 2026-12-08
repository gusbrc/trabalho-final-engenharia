package br.ufpi.normahub.notificacoes.entity;

import java.time.LocalDateTime;
import br.ufpi.normahub.notificacoes.enums.StatusContestacao;
import jakarta.persistence.*;

@Entity
@Table(name = "contestacoes")
public class Contestacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "notificacao_id",
        nullable = false,
        unique = true
    )
    private Notificacao notificacao;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String texto;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataEnvio;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusContestacao status;

    @Column(columnDefinition = "TEXT")
    private String justificativa;

    private LocalDateTime dataAnalise;

    @Version
    private Long versao;

    public Contestacao() {
    }

    public Contestacao(Notificacao notificacao, String texto) {
        this.notificacao = notificacao;
        this.texto = texto;
        this.dataEnvio = LocalDateTime.now();
        this.status = StatusContestacao.AGUARDANDO_ANALISE;
    }

    @PrePersist
    public void antesDePersistir() {
        if (dataEnvio == null) {
            dataEnvio = LocalDateTime.now();
        }
        if (status == null) {
            status = StatusContestacao.AGUARDANDO_ANALISE;
        }
    }

    public Long getId() {
        return id;
    }

    public Notificacao getNotificacao() {
        return notificacao;
    }

    public String getTexto() {
        return texto;
    }

    public LocalDateTime getDataEnvio() {
        return dataEnvio;
    }

    public StatusContestacao getStatus() {
        return status;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public LocalDateTime getDataAnalise() {
        return dataAnalise;
    }

    public Long getVersao() {
        return versao;
    }

    public void setStatus(StatusContestacao status) {
        this.status = status;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public void setDataAnalise(LocalDateTime dataAnalise) {
        this.dataAnalise = dataAnalise;
    }
}