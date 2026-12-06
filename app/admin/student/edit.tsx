import { BooleanInput, Edit, ReferenceInput, required, SelectInput, SimpleForm, TextInput } from "react-admin";
import { GenerateCodeButton } from "./code-button";

export const StudentEdit = () => (
    <Edit>
        <SimpleForm>
            <TextInput source="name" label="Nome" validate={[required()]} />
            <ReferenceInput source="classId" reference="classes" label="Turma">
                <SelectInput optionText="name" validate={[required()]} />
            </ReferenceInput>
            <BooleanInput source="active" label="Acesso ativo" />
            <GenerateCodeButton />
        </SimpleForm>
    </Edit>
);
