# Laravel application image (PHP-FPM), used by the "app" and "horizon" services.
# PHP 8.2 matches the version composer.lock was resolved for.
FROM php:8.2-fpm-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev libicu-dev \
    && docker-php-ext-install pdo_mysql zip intl bcmath pcntl opcache \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY docker-php.ini /usr/local/etc/php/conf.d/zz-consultsense.ini

WORKDIR /var/www/html

# Install dependencies first so this layer is cached between code changes.
COPY composer.json composer.lock ./
# Production builds pass COMPOSER_FLAGS=--no-dev.
ARG COMPOSER_FLAGS=""
RUN composer install --no-interaction --prefer-dist --no-scripts --no-autoloader $COMPOSER_FLAGS

COPY . .
RUN composer dump-autoload --optimize $COMPOSER_FLAGS \
    && chown -R www-data:www-data storage bootstrap/cache

EXPOSE 9000
CMD ["php-fpm"]
