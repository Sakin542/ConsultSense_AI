{{-- Plain-text alternative: raw output ({!! !!}) so URLs keep their "&". --}}
{!! $appName !!} — {!! $title !!}

{!! $greeting !!}

@foreach ($lines as $line)
{!! $line !!}

@endforeach
{!! $actionText !!}:
{!! $actionUrl !!}

This link expires in {!! $expires !!}. {!! $notice !!}

{!! $closing !!}
The ConsultSense AI Team

--
{!! $appName !!} · {!! $frontendUrl !!}
