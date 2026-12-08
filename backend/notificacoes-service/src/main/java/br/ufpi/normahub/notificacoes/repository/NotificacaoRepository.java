package br.ufpi.normahub.notificacoes.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import br.ufpi.normahub.notificacoes.entity.Notificacao;
import br.ufpi.normahub.notificacoes.enums.StatusNotificacao;

@Repository
public interface NotificacaoRepository
        extends JpaRepository<Notificacao, Long> {

    List<Notificacao> findByProprietarioId(Long proprietarioId);

    List<Notificacao> findByUnidadeId(Long unidadeId);

    List<Notificacao> findByStatus(StatusNotificacao status);

    @Query("""
        SELECT n FROM Notificacao n
        WHERE (:unidadeId IS NULL OR n.unidadeId = :unidadeId)
        AND (:status IS NULL OR n.status = :status)
        AND (:proprietarioId IS NULL
             OR n.proprietarioId = :proprietarioId)
        ORDER BY n.dataRegistro DESC
        """)
    List<Notificacao> buscarComFiltros(
        @Param("unidadeId") Long unidadeId,
        @Param("status") StatusNotificacao status,
        @Param("proprietarioId") Long proprietarioId
    );
}