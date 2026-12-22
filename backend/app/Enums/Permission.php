<?php

namespace App\Enums;

/**
 * Every ability the backend checks. Each case is registered as a Gate in
 * AppServiceProvider, so routes can use `can:manage-users` and code can use
 * `$user->can(Permission::ManageUsers->value)`.
 */
enum Permission: string
{
    // Administration
    case AccessAdminDashboard = 'access-admin-dashboard';
    case ManageUsers = 'manage-users';
    case ManageConsultations = 'manage-consultations';
    case ManageCategories = 'manage-categories';
    case ManageQuestions = 'manage-questions';
    case ModerateComments = 'moderate-comments';
    case ViewAiAnalysis = 'view-ai-analysis';
    case ViewAnalytics = 'view-analytics';
    case GenerateReports = 'generate-reports';
    case ManageSettings = 'manage-settings';

    // Citizen participation
    case AccessCitizenDashboard = 'access-citizen-dashboard';
    case ViewConsultations = 'view-consultations';
    case ParticipateInConsultations = 'participate-in-consultations';
    case SubmitComments = 'submit-comments';
    case SubmitSuggestions = 'submit-suggestions';
    case ViewOwnHistory = 'view-own-history';
    case ManageOwnProfile = 'manage-own-profile';
    case ViewOwnNotifications = 'view-own-notifications';
}
