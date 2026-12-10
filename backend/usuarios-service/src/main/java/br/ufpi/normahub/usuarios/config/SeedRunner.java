package br.ufpi.normahub.usuarios.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import br.ufpi.normahub.usuarios.entity.*;
import br.ufpi.normahub.usuarios.enums.Perfil;
import br.ufpi.normahub.usuarios.repository.*;

@Component
public class SeedRunner implements CommandLineRunner {

    private final UsuarioRepository usuarios;
    private final UnidadeRepository unidades;
    private final PasswordEncoder passwordEncoder;
    private final String senhaDemo;

    public SeedRunner(
            UsuarioRepository usuarios,
            UnidadeRepository unidades,
            PasswordEncoder passwordEncoder,
            @Value("${seed.senha-demo:}") String senhaDemo) {

        this.usuarios = usuarios;
        this.unidades = unidades;
        this.passwordEncoder = passwordEncoder;
        this.senhaDemo = senhaDemo;
    }

    @Override
    @Transactional
    public void run(String... args) {

        if (senhaDemo == null || senhaDemo.isBlank()) {
            throw new IllegalStateException(
                "Defina DEMO_PASSWORD para carregar os dados iniciais."
            );
        }

        // A ordem de insercao define os IDs em um banco vazio.
        garantirUsuario(
            "Administrador", "admin@normahub.com", Perfil.ADMINISTRADOR
        );
        Usuario joao = garantirUsuario(
            "João", "joao@normahub.com", Perfil.PROPRIETARIO
        );
        Usuario maria = garantirUsuario(
            "Maria", "maria@normahub.com", Perfil.PROPRIETARIO
        );

        garantirUnidade("101", "A", joao);
        garantirUnidade("102", "A", joao);
        garantirUnidade("201", "B", maria);
        garantirUnidade("202", "B", maria);
    }

    private Usuario garantirUsuario(
            String nome, String email, Perfil perfil) {

        return usuarios.findByEmailIgnoreCase(email)
            .orElseGet(() -> usuarios.save(new Usuario(
                nome,
                email,
                passwordEncoder.encode(senhaDemo),
                perfil
            )));
    }

    private void garantirUnidade(
            String numero, String bloco, Usuario proprietario) {

        if (!unidades.existsByBlocoAndNumero(bloco, numero)) {
            unidades.save(new Unidade(numero, bloco, proprietario));
        }
    }
}
