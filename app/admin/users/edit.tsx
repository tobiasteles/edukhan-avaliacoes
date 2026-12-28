import { BooleanInput, Edit, PasswordInput, required, SelectInput, SimpleForm, TextInput } from "react-admin";

export const UserEdit = () => (
    <Edit>
        <SimpleForm>
            <TextInput source="name" label="Nome" validate={[required()]} />
            <TextInput source="email" label="E-mail" type="email" validate={[required()]} />
            <SelectInput
                source="role"
                label="Perfil"
                choices={[
                    { id: "teacher", name: "Professor" },
                    { id: "admin", name: "Administrador" },
                ]}
            />
            <PasswordInput source="password" label="Nova senha (deixe vazio para manter)" />
            <BooleanInput source="active" label="Conta ativa" />
        </SimpleForm>
    </Edit>
);
