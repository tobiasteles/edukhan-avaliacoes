import { Create, ReferenceInput, required, SelectInput, SimpleForm, TextInput, useNotify, useRedirect } from "react-admin";

export const StudentCreate = () => {
    const notify = useNotify();
    const redirect = useRedirect();
    return (
        <Create
            mutationOptions={{
                onSuccess: (data: unknown) => {
                    const d = data as { name?: string; accessCode?: string };
                    notify(`Código de ${d.name}: ${d.accessCode} (anote agora, ele não será exibido de novo)`, {
                        type: "success",
                        autoHideDuration: 120000,
                    });
                    redirect("list", "students");
                },
            }}
        >
            <SimpleForm>
                <TextInput source="name" label="Nome" validate={[required()]} />
                <ReferenceInput source="classId" reference="classes" label="Turma">
                    <SelectInput optionText="name" validate={[required()]} />
                </ReferenceInput>
            </SimpleForm>
        </Create>
    );
};
