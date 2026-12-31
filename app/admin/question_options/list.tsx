import { BooleanField, Datagrid, List, ReferenceField, TextField } from "react-admin";

export const OptionList = () => (
    <List>
        <Datagrid bulkActionButtons={false} rowClick="edit">
            <TextField source="id" />
            <ReferenceField source="questionId" reference="questions" label="Questão">
                <TextField source="content" />
            </ReferenceField>
            <TextField source="content" label="Texto da Opção" />
            <BooleanField source="isCorrect" label="Correta?" />
        </Datagrid>
    </List>
);