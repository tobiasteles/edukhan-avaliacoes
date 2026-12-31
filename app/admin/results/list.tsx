import { Datagrid, DateField, List, NumberField, TextField, usePermissions } from "react-admin";

export const ExamResultList = () => {
    const admin = usePermissions().permissions === "admin";
    return (
    <List>
        <Datagrid rowClick={admin ? "edit" : false} bulkActionButtons={false}>
            
            {/* Agora mostramos a Prova e o Aluno */}
            <TextField source="examTitle" label="Prova" /> 
            <TextField source="studentName" label="Aluno" />

            <NumberField source="score" label="Pontuação" />
            <NumberField source="focusEvents" label="Saídas de foco" />
            <DateField source="startedAt" label="Início" showTime />
            <DateField source="completedAt" label="Finalizado em" showTime />
        </Datagrid>
    </List>
    );
};