package br.ufpi.normahub.usuarios.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import br.ufpi.normahub.usuarios.entity.Unidade;

@Repository
public interface UnidadeRepository
        extends JpaRepository<Unidade, Long> {

    List<Unidade> findAllByOrderByBlocoAscNumeroAsc();

    List<Unidade> findByProprietarioIdOrderByBlocoAscNumeroAsc(
        Long proprietarioId
    );

    boolean existsByBlocoAndNumero(String bloco, String numero);
}
