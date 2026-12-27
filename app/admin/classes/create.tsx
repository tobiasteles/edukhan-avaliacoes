import { PublicReportFields } from "./public-fields";
import { Create, required, SimpleForm, TextInput } from "react-admin";

export const ClassCreate = () => (
    <Create>
        <SimpleForm>
            <TextInput source="name" label="Nome da turma" validate={[required()]} />
            <PublicReportFields />
        </SimpleForm>
    </Create>
);
