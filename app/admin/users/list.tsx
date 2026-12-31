import { BooleanField, Datagrid, DateField, List, TextField } from "react-admin";

export const UserList = () => (
    <List>
        <Datagrid bulkActionButtons={false} rowClick="edit">
            <TextField source="name" label="Nome" />
            <TextField source="email" label="E-mail" />
            <TextField source="role" label="Perfil" />
            <BooleanField source="active" label="Ativo" />
            <DateField source="createdAt" label="Criado em" />
        </Datagrid>
    </List>
);
