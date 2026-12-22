{{--
    Branded email layout.

    No images: the logo is built from HTML, so it shows instantly in every
    mail app, never appears as an attachment and is never hidden behind
    "show images". Email clients ignore <style> blocks and modern CSS, so
    everything uses tables and inline styles.

    Shared data (appName, frontendUrl) comes from App\Support\BrandedMail,
    so templates never read configuration directly.
--}}
@php
    $frontend = $frontendUrl;
    $font = "'Plus Jakarta Sans','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
    // The four sentiment bars of the logo mark: [colour, height px].
    $bars = [['#138a72', 9], ['#f5a524', 14], ['#4c6ed1', 7], ['#e0412f', 12]];
@endphp
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>{{ $subject ?? $appName }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f5f9;-webkit-text-size-adjust:100%;">
    {{-- Inbox preview text (hidden) --}}
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{{ $preheader ?? '' }}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f5f9;">
        <tr>
            <td align="center" style="padding:36px 12px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;">

                    {{-- Logo: HTML speech-bubble mark with sentiment bars + wordmark --}}
                    <tr>
                        <td align="center" style="padding:0 0 24px;">
                            <a href="{{ $frontend }}" target="_blank" style="text-decoration:none;">
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td valign="middle" style="padding-right:10px;">
                                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border:2px solid #111827;border-radius:7px;background-color:#ffffff;">
                                                <tr>
                                                    <td height="20" valign="bottom" style="padding:4px 5px 4px 6px;height:20px;">
                                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                                            <tr>
                                                                @foreach ($bars as [$color, $height])
                                                                    <td valign="bottom" style="padding-right:2px;">
                                                                        <div style="width:4px;height:{{ $height }}px;background-color:{{ $color }};border-radius:2px;font-size:0;line-height:0;">&nbsp;</div>
                                                                    </td>
                                                                @endforeach
                                                            </tr>
                                                        </table>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                        <td valign="middle" style="font-family:{!! $font !!};font-size:22px;line-height:28px;font-weight:800;letter-spacing:-0.5px;color:#111827;white-space:nowrap;">
                                            ConsultSense<span style="color:#e0412f;">.</span>AI
                                        </td>
                                    </tr>
                                </table>
                            </a>
                        </td>
                    </tr>

                    {{-- Card --}}
                    <tr>
                        <td style="background-color:#ffffff;border-radius:14px;border:1px solid #e4e8ef;overflow:hidden;">
                            {{-- Sentiment stripe, echoing the bars in the logo --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td width="25%" height="4" style="background-color:#138a72;font-size:0;line-height:0;border-top-left-radius:14px;">&nbsp;</td>
                                    <td width="25%" height="4" style="background-color:#f5a524;font-size:0;line-height:0;">&nbsp;</td>
                                    <td width="25%" height="4" style="background-color:#4c6ed1;font-size:0;line-height:0;">&nbsp;</td>
                                    <td width="25%" height="4" style="background-color:#e0412f;font-size:0;line-height:0;border-top-right-radius:14px;">&nbsp;</td>
                                </tr>
                            </table>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="padding:40px 44px 36px;font-family:{!! $font !!};color:#111827;">
                                        @yield('content')
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Footer --}}
                    <tr>
                        <td align="center" style="padding:28px 24px 8px;font-family:{!! $font !!};">
                            <p style="margin:0 0 14px;font-size:12px;">
                                <a href="{{ $frontend }}" target="_blank" style="color:#4b5563;text-decoration:none;font-weight:600;">Website</a>
                                <span style="color:#c3c9d4;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
                                <a href="{{ $frontend }}/consultations" target="_blank" style="color:#4b5563;text-decoration:none;font-weight:600;">Consultations</a>
                                <span style="color:#c3c9d4;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
                                <a href="{{ $frontend }}/transparency" target="_blank" style="color:#4b5563;text-decoration:none;font-weight:600;">Transparency</a>
                            </p>
                            <p style="margin:0;font-size:11px;line-height:18px;color:#9aa0ac;">
                                {{ $footerNote ?? 'You received this email because of activity on your ConsultSense AI account.' }}<br>
                                ConsultSense AI &middot; Public consultation &amp; feedback intelligence platform<br>
                                &copy; {{ now()->year }} ConsultSense AI. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
