import { BooleanField, Datagrid, List, NumberField, TextField } from "react-admin";

export const ExamList = () => {
    return (
        <List>
            <Datagrid bulkActionButtons={false} rowClick="edit">
            <TextField source="title" label="Titulo" />
            <TextField source="description" label="Descrição" />
            <NumberField source="durationMinutes" label="Duração (min)" />
            <NumberField source="maxAttempts" label="Tentativas" />
            <BooleanField source="isActive" label="Ativa" />
            </Datagrid>
        </List>
    )
}