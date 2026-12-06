import { BooleanInput, Create, PasswordInput, required, SelectInput, SimpleForm, TextInput } from "react-admin";

export const UserCreate = () => (
    <Create>
        <SimpleForm>
            <TextInput source="name" label="Nome" validate={[required()]} />
            <TextInput source="email" label="E-mail" type="email" validate={[required()]} />
            <SelectInput
                source="role"
                label="Perfil"
                defaultValue="teacher"
                choices={[
                    { id: "teacher", name: "Professor" },
                    { id: "admin", name: "Administrador" },
                ]}
                validate={[required()]}
            />
            <PasswordInput source="password" label="Senha inicial (mín. 10 caracteres)" validate={[required()]} />
            <BooleanInput source="active" label="Conta ativa" defaultValue={true} />
        </SimpleForm>
    </Create>
);
