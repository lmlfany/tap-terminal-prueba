<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>{{ $isReset ? 'Recuperación de contraseña' : 'Tu cuenta en TAP Terminal' }}</title>
</head>
<body style="font-family: Arial, sans-serif; color: #333; line-height: 1.5;">
    <p>Hola, {{ $user->name }}:</p>

    @if ($isReset)
        <p>Recibimos una solicitud para recuperar tu contraseña. Esta es tu nueva contraseña temporal:</p>
    @else
        <p>Se creó tu cuenta en TAP Terminal. Estos son tus datos de acceso:</p>
    @endif

    <p>
        <strong>Usuario:</strong> {{ $user->email }}<br>
        <strong>Contraseña:</strong> <code style="font-size: 16px;">{{ $plainPassword }}</code>
    </p>

    <p>Por seguridad, no compartas este correo con nadie.</p>
</body>
</html>
