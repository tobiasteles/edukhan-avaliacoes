import polyglotI18nProvider from "ra-i18n-polyglot";
import english from "ra-language-english";

const um = "1 selecionado |||| %{smart_count} selecionados";
const pt = {
  ...english,
  ra: {
    ...english.ra,
    action: { ...english.ra.action, add: "Adicionar", back: "Voltar", bulk_actions: um, cancel: "Cancelar", clear_input_value: "Limpar", confirm: "Confirmar", create: "Novo", create_item: "Criar %{item}", delete: "Excluir", edit: "Editar", export: "Baixar lista", refresh: "Atualizar", remove: "Remover", save: "Salvar", search: "Buscar", sort: "Ordenar", undo: "Desfazer", unselect: "Desmarcar", close: "Fechar", open_menu: "Abrir menu", close_menu: "Fechar menu", select_all: "Selecionar tudo" },
    boolean: { true: "Sim", false: "Não", null: " " },
    page: { ...english.ra.page, create: "Novo cadastro: %{name}", dashboard: "Início", edit: "Editar: %{name}", list: "%{name}", loading: "Carregando", error: "Algo deu errado", not_found: "Página não encontrada", empty: "Nada cadastrado em %{name} ainda.", invite: "Quer cadastrar o primeiro?" },
    input: { ...english.ra.input, password: { toggle_visible: "Esconder senha", toggle_hidden: "Mostrar senha" } },
    message: { ...english.ra.message, are_you_sure: "Tem certeza?", delete_title: "Excluir %{name}", delete_content: "Tem certeza que quer excluir?", invalid_form: "Confira os campos marcados em vermelho.", loading: "Aguarde", yes: "Sim", no: "Não", unsaved_changes: "Há mudanças não salvas. Quer sair mesmo assim?", error: "Algo deu errado. Atualize a página e tente de novo." },
    navigation: { ...english.ra.navigation, no_results: "Nenhum resultado em %{name}", page_range_info: "%{offsetBegin}-%{offsetEnd} de %{total}", page_rows_per_page: "Linhas por página:", next: "Próxima página", previous: "Página anterior", skip_nav: "Pular para o conteúdo" },
    sort: { sort_by: "Ordenar por %{field_lower_first}", ASC: "crescente", DESC: "decrescente" },
    auth: { ...english.ra.auth, user_menu: "Minha conta", logout: "Sair" },
    notification: { ...english.ra.notification, created: "Cadastro salvo", updated: "Alteração salva |||| %{smart_count} alterações salvas", deleted: "Excluído |||| %{smart_count} excluídos", http_error: "Sem resposta do servidor. Confira a internet.", canceled: "Ação cancelada", logged_out: "Sua sessão terminou. Entre de novo." },
    validation: { ...english.ra.validation, required: "Preencha este campo" },
  },
  resources: {
    classes: { name: "Turma |||| Turmas" },
    students: { name: "Aluno |||| Alunos", fields: { classId: "Turma" } },
    exams: { name: "Prova |||| Provas", fields: { classIds: "Turmas" } },
    questions: { name: "Questão |||| Questões", fields: { examId: "Prova" } },
    question_options: { name: "Alternativa |||| Alternativas", fields: { questionId: "Questão" } },
    exam_results: { name: "Resultado |||| Resultados" },
    announcements: { name: "Aviso |||| Avisos" },
    users: { name: "Professor ou admin |||| Professores e admins" },
  },
};

export const i18nProvider = polyglotI18nProvider(() => pt, "pt", { allowMissing: true });
