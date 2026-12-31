import { 
    Create, 
    NumberInput, 
    ReferenceInput, 
    required, 
    SelectInput, 
    SimpleForm, 
    TextInput,    // Importe o TextInput
    // Importe o NumberInput para campos numéricos
} from "react-admin";
import { Alternativas } from "./alternativas";
import { UploadButtonCustom } from "../components/uploadButtonCustom";

export const QuestionCreate = () => (
    <Create
        redirect="list"
        transform={(data) =>
            data.type === "true_false" ? { ...data, alternativas: ["Verdadeiro", "Falso"] } : data
        }
    >
        <SimpleForm defaultValues={{ type: "multiple_choice" }}>
            <TextInput 
                source="content" 
                validate={[required()]} 
                label="Enunciado da Questão" 
                fullWidth 
                multiline 
            />
            <UploadButtonCustom source="imageSrc" label="Imagem do Enunciado (Gráfico/Figura)" />
            <SelectInput
                label="Tipo da questão"
                source="type"
                choices={[
                    { id: "multiple_choice", name: "Múltipla Escolha" },
                    { id: "true_false", name: "Verdadeiro ou Falso" }
                ]}
                validate={[required()]}
            />
            {/* Seleciona o Exame de uma lista vinda do banco */}
            <SelectInput
                label="Disciplina"
                source="subject"
                emptyText="(não informada)"
                choices={[
                    { id: "matematica", name: "Matemática" },
                    { id: "portugues", name: "Língua Portuguesa" },
                    { id: "outra", name: "Outra" }
                ]}
            />
            <ReferenceInput source="examId" reference="exams" label="Prova">
                <SelectInput optionText="title" validate={[required()]} />
            </ReferenceInput>
            <NumberInput source="order" validate={[required()]} label="Ordem de exibição" />
            <Alternativas />
        </SimpleForm>
    </Create>
);