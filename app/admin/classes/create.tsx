import { Create, required, SimpleForm, TextInput } from "react-admin";

export const ClassCreate = () => (
    <Create>
        <SimpleForm>
            <TextInput source="name" label="Nome da turma" validate={[required()]} />
        </SimpleForm>
    </Create>
);
