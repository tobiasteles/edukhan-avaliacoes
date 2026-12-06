import { Datagrid, DateField, List, ReferenceField, TextField } from "react-admin";

export const ClassList = () => (
    <List>
        <Datagrid rowClick="edit">
            <TextField source="name" label="Turma" />
            <ReferenceField source="ownerId" reference="users" label="Professor" emptyText="—" link={false}>
                <TextField source="name" />
            </ReferenceField>
            <DateField source="createdAt" label="Criada em" />
        </Datagrid>
    </List>
);
