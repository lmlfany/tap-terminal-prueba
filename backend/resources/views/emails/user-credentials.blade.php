{{-- Correo de alta y de recuperación. Estilos en línea y tablas: los clientes de correo ignoran casi todo el CSS externo. --}}
@php
    $title = $isReset ? 'Recuperación de contraseña' : 'Tu cuenta en TAP Terminal';
@endphp
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <title>{{ $title }}</title>
</head>
<body style="margin: 0; padding: 0; background: #F4F4EF;">
    {{-- Texto de vista previa en la bandeja de entrada --}}
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">
        {{ $isReset ? 'Tu contraseña temporal para entrar a TAP Terminal.' : 'Tus datos de acceso a TAP Terminal.' }}
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #F4F4EF;">
        <tr>
            <td align="center" style="padding: 32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                       style="max-width: 560px; font-family: Inter, 'Segoe UI', Arial, sans-serif; color: #1A1A14;">

                    {{-- Marca --}}
                    <tr>
                        <td style="padding: 0 0 20px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td width="36" height="36" align="center" valign="middle"
                                        style="width: 36px; height: 36px; background: #F5E33D; border-radius: 8px; font-size: 18px; font-weight: 700; color: #1A1A14;">T</td>
                                    <td style="padding-left: 10px; font-size: 16px; font-weight: 600;">TAP Terminal</td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Tarjeta --}}
                    <tr>
                        <td style="background: #FFFFFF; border-radius: 16px; padding: 32px;">
                            <p style="margin: 0 0 8px; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #6E6200;">
                                {{ $isReset ? 'Seguridad' : 'Bienvenida' }}
                            </p>
                            <h1 style="margin: 0 0 8px; font-size: 24px; line-height: 1.25; font-weight: 600;">{{ $title }}</h1>
                            <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #6B6B63;">
                                Hola, {{ $user->name }}.
                                @if ($isReset)
                                    Recibimos una solicitud para recuperar tu contraseña y generamos una temporal para que puedas entrar.
                                @else
                                    Se creó tu cuenta en TAP Terminal. Estos son tus datos de acceso.
                                @endif
                            </p>

                            {{-- Credenciales --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                                   style="background: #FAFAF7; border: 1px solid #E8E7E0; border-radius: 12px;">
                                <tr>
                                    <td style="padding: 16px 20px; border-bottom: 1px solid #E8E7E0;">
                                        <p style="margin: 0 0 4px; font-size: 12px; color: #6B6B63;">Usuario</p>
                                        <p style="margin: 0; font-size: 15px; font-weight: 500;">{{ $user->email }}</p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 16px 20px;">
                                        <p style="margin: 0 0 6px; font-size: 12px; color: #6B6B63;">{{ $isReset ? 'Contraseña temporal' : 'Contraseña' }}</p>
                                        <span style="display: inline-block; padding: 6px 12px; background: #FBF6CC; border-radius: 6px; font-family: Consolas, 'Courier New', monospace; font-size: 16px; font-weight: 600; letter-spacing: 0.04em; color: #1A1A14;">{{ $plainPassword }}</span>
                                    </td>
                                </tr>
                            </table>

                            {{-- Botón --}}
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0;">
                                <tr>
                                    <td style="background: #F5E33D; border-radius: 8px;">
                                        <a href="{{ $loginUrl }}"
                                           style="display: inline-block; padding: 12px 24px; font-size: 14px; font-weight: 600; color: #1A1A14; text-decoration: none;">Iniciar sesión</a>
                                    </td>
                                </tr>
                            </table>

                            {{-- Aviso --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                                   style="background: #EFEEE8; border-radius: 10px;">
                                <tr>
                                    <td style="padding: 14px 16px; font-size: 13px; line-height: 1.5; color: #6B6B63;">
                                        @if ($isReset)
                                            <strong style="color: #1A1A14;">¿No fuiste tú?</strong>
                                            Tu contraseña anterior ya no funciona y se cerraron tus sesiones abiertas. Avisa al administrador.
                                        @else
                                            <strong style="color: #1A1A14;">Por seguridad,</strong>
                                            cambia tu contraseña al entrar: haz clic en tu nombre (arriba a la derecha) → Cambiar contraseña.
                                        @endif
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Pie --}}
                    <tr>
                        <td align="center" style="padding: 20px 16px 0; font-size: 12px; line-height: 1.5; color: #6B6B63;">
                            Correo automático de TAP Terminal. No compartas este mensaje ni respondas a él.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
