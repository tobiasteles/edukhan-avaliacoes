import {  
    required, 
    SimpleForm, 
    TextInput,  // Importe o TextInput
    Edit,
    SelectInput,
    ReferenceInput,
    NumberInput
} from "react-admin";
import { UploadButtonCustom } from "../components/uploadButtonCustom";

// --- EDIÇÃO ---
export const QuestionEdit = () => (
    <Edit>
        <SimpleForm>
            <TextInput source="id" disabled label="ID da Questão" />
            <TextInput 
                source="content" 
                validate={[required()]} 
                label="Enunciado" 
                fullWidth 
                multiline 
            />
            <UploadButtonCustom source="imageSrc" label="Imagem do Enunciado (Gráfico/Figura)" />
            <SelectInput
                label="Tipo"
                source="type"
                choices={[
                    { id: "multiple_choice", name: "Múltipla Escolha" },
                    { id: "true_false", name: "Verdadeiro ou Falso" }
                ]}
            />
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
            <ReferenceInput source="examId" reference="exams" label="Exame">
                <SelectInput optionText="title" />
            </ReferenceInput>
            <NumberInput source="order" label="Ordem" />
        </SimpleForm>
    </Edit>
);