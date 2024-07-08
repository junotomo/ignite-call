import { Button, Heading, MultiStep, Text, TextInput } from "@ignite-ui/react";
import { Header, Container } from "../styles";
import { ConnectItem, ConnectBox, AuthError } from "./styles";
import { ArrowRight, Check } from "phosphor-react";

import { z } from "zod";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from 'next/router'
import { NextSeo } from "next-seo";


const registerFormSchema = z.object({
    username: z.string()
    .min(3, {message: 'O usuário precisa ter pelo menos 3 letras.'})
    .regex(/^([a-z\\-]+)$/i, {message: 'O usuário pode ter apenas letras e hifens.'})
    .transform(username => username.toLocaleLowerCase()),
    name: z
        .string()
        .min(3,  {message: 'O usuário precisa ter pelo menos 3 letras.'}),
})


type RegisterFormData = z.infer<typeof registerFormSchema>

export default function ConnectCalendar(){

    const session = useSession()
    const router = useRouter()

    const hasAuthError = !!router.query.error
    const isSignedId = session.status === 'authenticated'

    async function handleConnectCalendar() {
        await signIn('google')
    }
    async function handleNavigateToNextStep() {
        await router.push('/register/time-intervals')
    }
    return (
        <>
         <NextSeo title="Conecte sua agenda do Google | Ignite Call" noindex />
            <Container>
                <Header>
                    <Heading as="strong">Bem-vindo ao Ignite Call</Heading>
                    <Text>
                        Precisamos de algumas informações para criar o seu perfil!"
                    </Text>
                    <MultiStep size={4} currentStep={2}>

                    </MultiStep>
                </Header>

                <ConnectBox>
                    <ConnectItem>
                        <Text>Google Calendar</Text>
                        {isSignedId ? (
                            <Button  size="sm" disabled>
                            Conectado
                            <Check />
                            </Button>
                        ) : (
                            <Button variant="secondary" size="sm" onClick={handleConnectCalendar}>
                                Conectar
                                <ArrowRight/>
                            </Button>
                            )
                        }
                        
                    </ConnectItem>
                    {hasAuthError && (
                        <AuthError size='sm'>
                            Falha ao se conectar ao Google, verifique se você habilitou as
                            permissões de acesso ao Google Calendar
                        </AuthError>
                    )}
                    <Button
                        onClick={handleNavigateToNextStep}
                        type="submit"
                        disabled={!isSignedId}
                    >
                        Próximo passo
                        <ArrowRight/>
                    </Button>
                </ConnectBox>
        
            </Container>
        </>
    )
}