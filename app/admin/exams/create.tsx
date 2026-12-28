import { 
    BooleanInput,
    ReferenceArrayInput,
    SelectArrayInput,
    Create, 
    NumberInput,
    required, 
    SimpleForm, 
    TextInput,
} from "react-admin";

export const ExamCreate = () => {
    return (
        <Create>
            <SimpleForm>
                {/* Use TextInput para textos e NumberInput para números */}
                <TextInput source="title" label="Título" validate={[required()]} />
                <TextInput source="description" label="Descrição" validate={[required()]} />
                <NumberInput source="durationMinutes" label="Duração (minutos)" defaultValue={60} min={1} max={600} validate={[required()]} />
                <NumberInput source="maxAttempts" label="Tentativas por aluno" defaultValue={1} min={1} max={20} validate={[required()]} />
                <TextInput source="series" label="Série de provas (opcional)" helperText="Ex.: diagnostico-2026. Provas com a mesma série e rodadas 1, 2... permitem medir evolução." />
                <NumberInput source="round" label="Rodada na série (1 = primeira prova)" defaultValue={1} min={1} max={20} />
                <ReferenceArrayInput source="classIds" reference="classes" label="Turmas que podem fazer a prova">
                    <SelectArrayInput optionText="name" label="Turmas que podem fazer a prova" />
                </ReferenceArrayInput>
                <BooleanInput source="isActive" label="Prova ativa (visível aos alunos)" defaultValue={true} />
                <BooleanInput source="showAnswers" label="Mostrar gabarito ao aluno após finalizar" defaultValue={false} />
            </SimpleForm>
        </Create>
    )
}