import { BooleanField, Datagrid, DateField, List, ReferenceField, TextField } from "react-admin";

export const ClassList = () => (
    <List>
        <Datagrid bulkActionButtons={false} rowClick="edit">
            <TextField source="name" label="Turma" />
            <ReferenceField source="ownerId" reference="users" label="Professor" emptyText="—" link={false}>
                <TextField source="name" />
            </ReferenceField>
            <TextField source="unit" label="Unidade" emptyText="—" />
            <TextField source="cohort" label="Grupo" />
            <BooleanField source="publicReport" label="Pública" />
            <DateField source="createdAt" label="Criada em" />
        </Datagrid>
    </List>
);
