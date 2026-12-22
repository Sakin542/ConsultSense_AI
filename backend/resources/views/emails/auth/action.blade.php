{{--
    One-button account email (verify email, reset password, ...).
    Data: preheader, badge, accent, tint, title, greeting, lines[],
          actionText, actionUrl, expires, notice, closing
--}}
@extends('emails.layouts.brand')

@section('content')
    {{-- Badge --}}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">
        <tr>
            <td style="padding:6px 14px;border-radius:999px;background-color:{{ $tint }};color:{{ $accent }};font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;">{{ $badge }}</td>
        </tr>
    </table>

    <h1 style="margin:0 0 18px;font-size:26px;line-height:34px;font-weight:800;letter-spacing:-0.4px;color:#111827;">{{ $title }}</h1>

    <p style="margin:0 0 14px;font-size:16px;line-height:26px;color:#111827;font-weight:600;">{{ $greeting }}</p>

    @foreach ($lines as $line)
        <p style="margin:0 0 14px;font-size:15px;line-height:25px;color:#4b5563;">{{ $line }}</p>
    @endforeach

    {{-- Button (table-based so it renders in Outlook too) --}}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 26px;">
        <tr>
            <td align="center" style="border-radius:12px;background-color:#111827;box-shadow:0 6px 16px rgba(17,24,39,0.22);">
                <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block;padding:15px 34px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;letter-spacing:0.2px;">{{ $actionText }} &nbsp;&rarr;</a>
            </td>
        </tr>
    </table>

    {{-- Expiry / security notice --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
        <tr>
            <td style="padding:14px 16px;border-radius:12px;background-color:#f6f8fb;border:1px solid #e8ecf2;font-size:13px;line-height:21px;color:#4b5563;">
                <strong style="color:#111827;">This link expires in {{ $expires }}.</strong><br>
                {{ $notice }}
            </td>
        </tr>
    </table>

    <p style="margin:0 0 4px;font-size:15px;line-height:24px;color:#4b5563;">{{ $closing }}</p>
    <p style="margin:0 0 28px;font-size:15px;line-height:24px;color:#111827;font-weight:700;">The ConsultSense AI Team</p>

    {{-- Fallback link --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
            <td style="border-top:1px solid #eceff4;padding-top:18px;font-size:12px;line-height:19px;color:#9aa0ac;">
                Button not working? Copy and paste this link into your browser:<br>
                <a href="{{ $actionUrl }}" target="_blank" style="color:#4c6ed1;word-break:break-all;text-decoration:underline;">{{ $actionUrl }}</a>
            </td>
        </tr>
    </table>
@endsection
