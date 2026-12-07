<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Correo con usuario y contraseña (alta y recuperación). */
class UserCredentialsMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $plainPassword,
        public bool $isReset = false,
    ) {}

    /** Asunto del correo. */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->isReset
                ? 'Recuperación de contraseña - TAP Terminal'
                : 'Tu cuenta en TAP Terminal',
        );
    }

    /** Vista del correo; el botón lleva al login del frontend. */
    public function content(): Content
    {
        return new Content(
            view: 'emails.user-credentials',
            with: ['loginUrl' => rtrim(config('app.frontend_url'), '/').'/login'],
        );
    }
}
