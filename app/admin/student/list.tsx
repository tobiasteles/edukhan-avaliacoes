import {
    BooleanField,
    CreateButton,
    Datagrid,
    DateField,
    List,
    ReferenceField,
    TextField,
    TopToolbar,
} from "react-admin";
import { BulkAddStudentsButton } from "./bulk-add-button";

const Actions = () => (
    <TopToolbar>
        <CreateButton />
        <BulkAddStudentsButton />
    </TopToolbar>
);

export const StudentList = () => (
    <List actions={<Actions />}>
        <Datagrid bulkActionButtons={false} rowClick="edit">
            <TextField source="name" label="Nome" />
            <ReferenceField source="classId" reference="classes" label="Turma" emptyText="—" link={false}>
                <TextField source="name" />
            </ReferenceField>
            <BooleanField source="active" label="Acesso ativo" />
            <DateField source="codeIssuedAt" label="Código emitido em" showTime />
        </Datagrid>
    </List>
);
