package br.ufpi.normahub.notificacoes;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import br.ufpi.normahub.notificacoes.client.UsuariosClient;
import br.ufpi.normahub.notificacoes.dto.UnidadeResponseDTO;
import br.ufpi.normahub.notificacoes.entity.Notificacao;
import br.ufpi.normahub.notificacoes.repository.*;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.hasSize;

@SpringBootTest
@AutoConfigureMockMvc
class NotificacoesServiceApplicationTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private NotificacaoRepository notificacoes;

    @Autowired
    private ContestacaoRepository contestacoes;

    @MockitoBean
    private UsuariosClient usuariosClient;

    @BeforeEach
    void preparar() {

        contestacoes.deleteAll();
        notificacoes.deleteAll();

        when(usuariosClient.buscarUnidade(
                eq(1L), anyString()))
            .thenReturn(new UnidadeResponseDTO(
                1L, "101", "A", 2L
            ));
    }

    private RequestPostProcessor admin() {
        return usuario(1L, "ADMINISTRADOR");
    }

    private RequestPostProcessor proprietario() {
        return usuario(2L, "PROPRIETARIO");
    }

    private RequestPostProcessor outroProprietario() {
        return usuario(3L, "PROPRIETARIO");
    }

    private RequestPostProcessor usuario(Long id, String perfil) {

        return jwt()
            .jwt(token -> token
                .subject("usuario@normahub.com")
                .claim("userId", id)
                .claim("perfil", perfil)
            )
            .authorities(
                new SimpleGrantedAuthority("ROLE_" + perfil)
            );
    }

    private Notificacao criarNotificacao() {

        return notificacoes.save(
            new Notificacao(
                1L, 2L, "Barulho",
                "Barulho excessivo", LocalDate.now()
            )
        );
    }

    private void criarContestacao(Long id) throws Exception {

        mvc.perform(post(
                "/api/notificacoes/{id}/contestacao", id
            )
            .with(proprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"texto":"Solicito revisao da notificacao."}
                """))
            .andExpect(status().isCreated());
    }

    @Test
    void contextoCarrega() {
    }

    @Test
    void administradorPodeCriarNotificacao() throws Exception {

        mvc.perform(post("/api/notificacoes")
            .with(admin())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "unidadeId":1,
                    "tipoInfracao":"Barulho",
                    "descricao":"Barulho excessivo",
                    "dataOcorrencia":"2026-12-08"
                }
                """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("PENDENTE"))
            .andExpect(jsonPath("$.proprietarioId").value(2));
    }

    @Test
    void proprietarioNaoPodeCriarNotificacao() throws Exception {

        mvc.perform(post("/api/notificacoes")
            .with(proprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "unidadeId":1,
                    "tipoInfracao":"Barulho",
                    "descricao":"Barulho excessivo",
                    "dataOcorrencia":"2026-12-08"
                }
                """))
            .andExpect(status().isForbidden());
    }

    @Test
    void administradorPodeListarTodas() throws Exception {

        criarNotificacao();

        notificacoes.save(new Notificacao(
            2L, 3L, "Lixo", "Descarte irregular",
            LocalDate.now()
        ));

        mvc.perform(get("/api/notificacoes").with(admin()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void proprietarioVisualizaSomenteAsSuas() throws Exception {

        criarNotificacao();

        notificacoes.save(new Notificacao(
            2L, 3L, "Lixo", "Descarte irregular",
            LocalDate.now()
        ));

        mvc.perform(get("/api/notificacoes")
            .with(proprietario()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].proprietarioId").value(2));
    }

    @Test
    void administradorPodeFiltrarPorUnidade() throws Exception {

        criarNotificacao();

        notificacoes.save(new Notificacao(
            2L, 3L, "Lixo", "Descarte irregular",
            LocalDate.now()
        ));

        mvc.perform(get("/api/notificacoes")
            .param("unidadeId", "1")
            .param("status", "PENDENTE")
            .with(admin()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void proprietarioNaoAcessaNotificacaoAlheia() throws Exception {

        Long id = criarNotificacao().getId();

        mvc.perform(get("/api/notificacoes/{id}", id)
            .with(outroProprietario()))
            .andExpect(status().isForbidden());
    }

    @Test
    void proprietarioPodeContestar() throws Exception {

        Long id = criarNotificacao().getId();

        criarContestacao(id);

        mvc.perform(get("/api/notificacoes/{id}", id)
            .with(proprietario()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status")
                .value("CONTESTADA"))
            .andExpect(jsonPath("$.contestacao.status")
                .value("AGUARDANDO_ANALISE"))
            .andExpect(jsonPath("$.contestavel")
                .value(false));
    }

    @Test
    void naoPermiteContestacaoDuplicada() throws Exception {

        Long id = criarNotificacao().getId();
        criarContestacao(id);

        mvc.perform(post(
                "/api/notificacoes/{id}/contestacao", id)
            .with(proprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"texto":"Segunda tentativa."}
                """))
            .andExpect(status().isConflict());
    }

    @Test
    void naoPermiteContestacaoForaDoPrazo() throws Exception {

        Notificacao notificacao = new Notificacao(
            1L, 2L, "Barulho", "Descricao",
            LocalDate.now().minusDays(6)
        );

        notificacao.setDataRegistro(
            LocalDateTime.now().minusDays(6)
        );

        Long id = notificacoes.save(notificacao).getId();

        mvc.perform(post(
                "/api/notificacoes/{id}/contestacao", id)
            .with(proprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"texto":"Contestacao fora do prazo."}
                """))
            .andExpect(status().isConflict());
    }

    @Test
    void administradorPodeAceitarContestacao() throws Exception {

        Long id = criarNotificacao().getId();
        criarContestacao(id);

        mvc.perform(patch(
                "/api/notificacoes/{id}/contestacao", id)
            .with(admin())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"decisao":"ACEITA"}
                """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ENCERRADA"))
            .andExpect(jsonPath("$.contestacao.status")
                .value("ACEITA"));
    }

    @Test
    void rejeicaoExigeJustificativa() throws Exception {

        Long id = criarNotificacao().getId();
        criarContestacao(id);

        mvc.perform(patch(
                "/api/notificacoes/{id}/contestacao", id)
            .with(admin())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"decisao":"REJEITADA"}
                """))
            .andExpect(status().isBadRequest());
    }

    @Test
    void administradorPodeRejeitarContestacao() throws Exception {

        Long id = criarNotificacao().getId();
        criarContestacao(id);

        mvc.perform(patch(
                "/api/notificacoes/{id}/contestacao", id)
            .with(admin())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "decisao":"REJEITADA",
                    "justificativa":"Infracao confirmada."
                }
                """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ENCERRADA"));

        mvc.perform(get("/api/notificacoes/{id}", id)
            .with(proprietario()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.contestacao.status")
                .value("REJEITADA"))
            .andExpect(jsonPath("$.contestacao.justificativa")
                .value("Infracao confirmada."));
    }

    @Test
    void proprietarioNaoPodeAnalisarContestacao() throws Exception {

        Long id = criarNotificacao().getId();
        criarContestacao(id);

        mvc.perform(patch(
                "/api/notificacoes/{id}/contestacao", id)
            .with(proprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"decisao":"ACEITA"}
                """))
            .andExpect(status().isForbidden());
    }

    @Test
    void naoPermiteAcessoSemToken() throws Exception {

        mvc.perform(get("/api/notificacoes"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void naoPermiteTokenInvalido() throws Exception {

        mvc.perform(get("/api/notificacoes")
            .header("Authorization", "Bearer token-invalido"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void notificacaoInexistenteRetorna404() throws Exception {

        mvc.perform(get("/api/notificacoes/999999")
            .with(admin()))
            .andExpect(status().isNotFound());
    }

    @Test
    void naoPermiteContestarNotificacaoAlheia() throws Exception {

        Long id = criarNotificacao().getId();

        mvc.perform(post(
                "/api/notificacoes/{id}/contestacao", id)
            .with(outroProprietario())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"texto":"Tentativa de acesso indevido."}
                """))
            .andExpect(status().isForbidden());
    }

    @Test
    void indisponibilidadeDeUsuariosRetorna503() throws Exception {

        when(usuariosClient.buscarUnidade(
                eq(1L), anyString()))
            .thenThrow(new RuntimeException(
                "Servico indisponivel"
            ));

        mvc.perform(post("/api/notificacoes")
            .with(admin())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "unidadeId":1,
                    "tipoInfracao":"Barulho",
                    "descricao":"Descricao",
                    "dataOcorrencia":"2026-12-08"
                }
                """))
            .andExpect(status().isServiceUnavailable());
    }
}