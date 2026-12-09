package br.ufpi.normahub.usuarios.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "unidades",
    uniqueConstraints = @UniqueConstraint(
        columnNames = {"bloco", "numero"}
    )
)
public class Unidade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 10)
    private String numero;

    @Column(nullable = false, length = 10)
    private String bloco;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "proprietario_id", nullable = false)
    private Usuario proprietario;

    protected Unidade() {
    }

    public Unidade(String numero, String bloco, Usuario proprietario) {
        this.numero = numero;
        this.bloco = bloco;
        this.proprietario = proprietario;
    }

    public Long getId() {
        return id;
    }

    public String getNumero() {
        return numero;
    }

    public String getBloco() {
        return bloco;
    }

    public Usuario getProprietario() {
        return proprietario;
    }
}
