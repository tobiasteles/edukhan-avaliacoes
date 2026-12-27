import { PublicReportFields } from "./public-fields";
import { Edit, required, SimpleForm, TextInput } from "react-admin";

export const ClassEdit = () => (
    <Edit>
        <SimpleForm>
            <TextInput source="name" label="Nome da turma" validate={[required()]} />
            <PublicReportFields />
        </SimpleForm>
    </Edit>
);
