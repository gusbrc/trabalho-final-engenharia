package br.ufpi.normahub.notificacoes.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import br.ufpi.normahub.notificacoes.entity.Contestacao;

@Repository
public interface ContestacaoRepository
        extends JpaRepository<Contestacao, Long> {

    Optional<Contestacao> findByNotificacaoId(Long notificacaoId);

    boolean existsByNotificacaoId(Long notificacaoId);
}