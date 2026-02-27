import { useMemo } from 'react';
import type { Language } from '@/src/store/locale-store';
import { useLocaleStore } from '@/src/store/locale-store';

export type TranslationKey =
  // Tabs
  | 'tab.home'
  | 'tab.myJobs'
  | 'tab.myOffers'
  | 'tab.messages'
  | 'tab.profile'
  | 'tab.courses'
  | 'tab.profiles'
  | 'tab.post'
  // Courses
  | 'courses.chapters'
  | 'courses.lessons'
  | 'courses.empty'
  | 'courses.publish'
  | 'courses.searchPlaceholder'
  | 'courses.loginToWatch'
  | 'courses.filter.all'
  | 'courses.filter.free'
  | 'courses.filter.paid'
  | 'courses.category.all'
  | 'courses.category.interview'
  | 'courses.category.skills'
  | 'courses.category.career'
  | 'courses.view.all'
  | 'courses.view.favorites'
  | 'courses.view.purchased'
  // Profile Menu
  | 'profile.dashboard'
  | 'profile.myAccount'
  | 'profile.settings'
  | 'profile.themeMode'
  | 'profile.plans'
  | 'profile.termsOfUse'
  | 'profile.confidentiality'
  | 'profile.language'
  | 'profile.logout'
  | 'profile.companyProfile'
  | 'profile.candidateProfile'
  | 'profile.loginRequired'
  | 'profile.loginSubtitle'
  // Profiles
  | 'profiles.mySkills'
  | 'profiles.myCompanies'
  | 'profiles.noSkills'
  | 'profiles.noCompanies'
  | 'profiles.noVideos'
  | 'profiles.loginToView'
  | 'profiles.loginRequired'
  | 'profiles.searchPlaceholder'
  // Theme
  | 'theme.option.auto'
  | 'theme.option.light'
  | 'theme.option.dark'
  // Common
  | 'common.back'
  | 'common.save'
  | 'common.cancel'
  | 'common.continue'
  | 'common.skip'
  | 'common.edit'
  | 'common.delete'
  | 'common.apply'
  | 'common.search'
  | 'common.filter'
  | 'common.loading'
  | 'common.uploading'
  | 'common.success'
  | 'common.error'
  | 'common.confirm'
  | 'common.login'
  | 'common.signUp'
  | 'common.loginRequired'
  | 'common.loginToUseFeature'
  | 'common.loginToSave'
  | 'common.loginToComment'
  | 'common.loginToShare'
  | 'common.loginToApply'
  | 'common.loginToChat'
  // Auth
  | 'auth.login'
  | 'auth.register'
  | 'auth.signUp'
  | 'auth.email'
  | 'auth.password'
  | 'auth.passwordMin'
  | 'auth.selectRole'
  | 'auth.recruiter'
  | 'auth.candidate'
  | 'auth.googleLogin'
  | 'auth.alreadyHaveAccount'
  | 'auth.dontHaveAccount'
  | 'auth.loginPrompt'
  | 'auth.signUpPrompt'
  // Auth Errors
  | 'auth.error.emailRequired'
  | 'auth.error.emailInvalid'
  | 'auth.error.passwordRequired'
  | 'auth.error.passwordMin'
  | 'auth.error.emailNotRegistered'
  | 'auth.error.emailAlreadyRegistered'
  | 'auth.error.incorrectPassword'
  | 'auth.error.databaseError'
  // Plans
  | 'plans.title'
  | 'plans.subtitle'
  | 'plans.currentPlan'
  | 'plans.free.name'
  | 'plans.free.price'
  | 'plans.free.description'
  | 'plans.free.feature1'
  | 'plans.free.feature2'
  | 'plans.free.feature3'
  | 'plans.free.feature4'
  | 'plans.free.feature5'
  | 'plans.plus.name'
  | 'plans.plus.price'
  | 'plans.plus.description'
  | 'plans.plus.feature1'
  | 'plans.plus.feature2'
  | 'plans.plus.feature3'
  | 'plans.plus.feature4'
  | 'plans.premium.name'
  | 'plans.premium.price'
  | 'plans.premium.description'
  | 'plans.premium.feature1'
  | 'plans.premium.feature2'
  | 'plans.premium.feature3'
  | 'plans.premium.feature4'
  | 'plans.plan'
  | 'plans.upgrade'
  | 'plans.subscribe'
  | 'plans.alreadySubscribed'
  | 'plans.alreadySubscribedMessage'
  | 'plans.confirmUpgrade'
  | 'plans.confirmDowngrade'
  | 'plans.confirmSubscribe'
  | 'plans.upgradeMessage'
  | 'plans.downgradeMessage'
  | 'plans.subscribeMessage'
  | 'plans.forUpgrade'
  | 'plans.upgradeSuccess'
  | 'plans.upgradedTo'
  | 'plans.upgradeCost'
  | 'plans.downgradeSuccess'
  | 'plans.downgradedTo'
  | 'plans.subscribeSuccess'
  | 'plans.subscribedTo'
  | 'plans.cancelTitle'
  | 'plans.cancelMessage'
  | 'plans.confirmCancel'
  | 'plans.cancelSuccess'
  | 'plans.cancelSuccessMessage'
  | 'plans.cancelSubscription'
  | 'plans.resumeSubscription'
  | 'plans.resumeTitle'
  | 'plans.resumeMessage'
  | 'plans.confirmResume'
  | 'plans.resumeSuccess'
  | 'plans.resumeSuccessMessage'
  | 'plans.renewsOn'
  | 'plans.expiresOn'
  | 'plans.noSubscription'
  | 'plans.bonusCredits'
  // Credits
  | 'credits.balance'
  | 'credits.credits'
  | 'credits.useForAI'
  | 'credits.insufficientTitle'
  | 'credits.insufficientMessage'
  | 'credits.toUseFeature'
  | 'credits.currentBalance'
  | 'credits.buyCredits'
  | 'credits.demoTitle'
  | 'credits.demoMessage'
  | 'credits.consumeError'
  // Subscription Feature Gates
  | 'subscription.featureLockedTitle'
  | 'subscription.featureLockedMessage'
  | 'subscription.upgradePlan'
  // Company Profile
  | 'companyProfile.title'
  | 'companyProfile.subtitle'
  | 'companyProfile.logo'
  | 'companyProfile.name'
  | 'companyProfile.website'
  | 'companyProfile.description'
  | 'companyProfile.vision'
  | 'companyProfile.address'
  | 'companyProfile.contact'
  | 'companyProfile.video'
  | 'companyProfile.uploadLogo'
  | 'companyProfile.uploadVideo'
  | 'companyProfile.saveSuccess'
  | 'companyProfile.videoReady'
  | 'companyProfile.videoUploadFailed'
  // Candidate Profile
  | 'candidateProfile.title'
  | 'candidateProfile.subtitle'
  | 'candidateProfile.photo'
  | 'candidateProfile.name'
  | 'candidateProfile.title_field'
  | 'candidateProfile.bio'
  | 'candidateProfile.skills'
  | 'candidateProfile.education'
  | 'candidateProfile.experience'
  | 'candidateProfile.languages'
  | 'candidateProfile.video'
  | 'candidateProfile.uploadPhoto'
  | 'candidateProfile.uploadVideo'
  | 'candidateProfile.saveSuccess'
  // Home/Feed
  | 'home.searchPlaceholder'
  | 'home.filterButton'
  | 'home.loginPrompt'
  | 'home.loginSubtitle'
  | 'home.loginButton'
  | 'home.signUpButton'
  // Filters
  | 'filter.title'
  | 'filter.videoType'
  | 'filter.allVideos'
  | 'filter.jobOffers'
  | 'filter.candidateVideos'
  | 'filter.jobType'
  | 'filter.contractType'
  | 'filter.workLocation'
  | 'filter.salary'
  | 'filter.salaryPeriod'
  | 'filter.languages'
  | 'filter.otherPreferences'
  | 'filter.dailyNotification'
  | 'filter.dailyNotificationDesc'
  | 'filter.reset'
  | 'filter.apply'
  | 'filter.saveFilters'
  | 'filter.allWorkTypes'
  | 'filter.allLocations'
  | 'filter.fullTime'
  | 'filter.partTime'
  | 'filter.consultant'
  | 'filter.intern'
  | 'filter.permanent'
  | 'filter.temporary'
  | 'filter.freelance'
  | 'filter.onSite'
  | 'filter.remote'
  | 'filter.hybrid'
  | 'filter.perHour'
  | 'filter.perDay'
  | 'filter.perMonth'
  | 'filter.perYear'
  // My Jobs/Offers
  | 'myJobs.title'
  | 'myJobs.loginPrompt'
  | 'myJobs.noJobs'
  | 'myJobs.openToApply'
  | 'myJobs.edit'
  | 'myJobs.delete'
  | 'myJobs.myApplications'
  | 'myJobs.myResumes'
  | 'myJobs.createResume'
  // Apply
  | 'apply.title'
  | 'apply.selectResume'
  | 'apply.noResumesAvailable'
  | 'apply.createResumeFirst'
  | 'apply.submit'
  | 'apply.applicationSubmitted'
  | 'apply.screeningQuestions'
  | 'apply.screeningQuestionsHint'
  | 'apply.yourAnswer'
  | 'apply.pleaseAnswerAllQuestions'
  // Messages
  | 'messages.title'
  | 'messages.loginPrompt'
  | 'messages.noMessages'
  | 'messages.loginRequired'
  | 'messages.loginSubtitle'
  | 'messages.noMessagesSubtitle'
  | 'messages.userNotAvailable'
  | 'messages.chatNotConnected'
  | 'messages.failedToCreateChat'
  | 'myJobs.loginRequired'
  | 'myJobs.loginSubtitle'
  // Contacts
  | 'contacts.userNotAvailable'
  | 'contacts.addedSuccessfully'
  | 'contacts.alreadyExists'
  | 'contacts.failedToAdd'
  // Common (info)
  | 'common.info'
  // Chat
  | 'chat.deleteChat'
  | 'chat.deleteChatConfirm'
  | 'chat.deleteError'
  | 'chat.pin'
  | 'chat.unpin'
  // Post
  | 'post.title'
  | 'post.loginPrompt'
  | 'post.loginRequired'
  | 'post.loginSubtitle'
  | 'post.record'
  | 'post.upload'
  | 'post.continue'
  | 'post.skip'
  | 'post.publish'
  | 'post.saveAsDraft'
  | 'post.whatToCreate'
  | 'post.selectOption'
  | 'post.postJobOffer'
  | 'post.postJobOfferDesc'
  | 'post.postVideoContent'
  | 'post.postVideoContentRecruiter'
  | 'post.postVideoContentCandidate'
  | 'post.postVideoContentRecruiterDesc'
  | 'post.postVideoContentCandidateDesc'
  | 'post.addCV'
  | 'post.addCVDesc'
  | 'post.uploadVideo'
  | 'post.reuploadVideo'
  | 'post.recordAgain'
  | 'post.recordVideoOffer'
  | 'post.recordVideoOfferDesc'
  | 'post.pickAFrame'
  | 'post.captureThisFrame'
  | 'post.firstFrame'
  | 'post.uploadCover'
  | 'post.noCoverSelected'
  // Applicants
  | 'applicants.title'
  | 'applicants.count'
  | 'applicants.noApplicants'
  | 'applicants.name'
  | 'applicants.appliedDate'
  | 'applicants.matchScore'
  | 'applicants.resumeDetail'
  | 'applicants.resumeVideo'
  | 'applicants.resumeText'
  | 'applicants.viewCount'
  | 'applicants.viewDuration'
  | 'applicants.viewProfile'
  | 'applicants.reject'
  | 'applicants.approve'
  | 'applicants.message'
  | 'applicants.addFriend'
  // CV & Resume
  | 'cv.uploadTitle'
  | 'cv.uploadSubtitle'
  | 'cv.tapToUpload'
  | 'cv.supportedFormats'
  | 'cv.changeFile'
  | 'cv.analyzingCV'
  | 'cv.analyzeCV'
  | 'cv.skipUpload'
  | 'cv.tips'
  | 'cv.tip1'
  | 'cv.tip2'
  | 'cv.tip3'
  | 'cv.noFileSelected'
  | 'cv.pleaseUploadCV'
  | 'cv.analysisComplete'
  // My Jobs
  | 'myJobs.applications'
  | 'myJobs.resumes'
  | 'myJobs.mySkills'
  | 'myJobs.offers'
  | 'myJobs.company'
  | 'myJobs.candidates'
  | 'myJobs.noApplications'
  | 'myJobs.noResumes'
  | 'myJobs.noSkillsVideos'
  | 'myJobs.noCompanyVideos'
  | 'myJobs.noCandidates'
  | 'myJobs.createResume'
  | 'myJobs.createSkillsVideo'
  | 'myJobs.createCompanyVideo'
  | 'myJobs.searchCandidates'
  | 'myJobs.appliedPosition'
  | 'myJobs.aiMatchScore'
  // Company detail
  | 'company.visitCompany'
  | 'company.recruiterProfile'
  | 'company.jobOffers'
  | 'company.companyVideos'
  | 'company.noVideosYet'
  | 'company.deleteConfirmTitle'
  | 'company.deleteConfirmMessage'
  | 'company.deleted'
  | 'company.deleteError'
  // Apply
  | 'apply.title'
  | 'apply.selectResume'
  | 'apply.noResumesAvailable'
  | 'apply.createResumeFirst'
  | 'apply.submit'
  | 'apply.applicationSubmitted'
  | 'apply.screeningQuestions'
  | 'apply.screeningQuestionsHint'
  | 'apply.yourAnswer'
  | 'apply.pleaseAnswerAllQuestions'
  // CV Steps
  | 'cvSteps.experience'
  | 'cvSteps.education'
  | 'cvSteps.languages'
  | 'cvSteps.bio'
  | 'cvSteps.video'
  | 'cvSteps.questions'
  | 'cvSteps.verification'
  | 'cvSteps.finish'
  | 'cvSteps.addExperience'
  | 'cvSteps.addEducation'
  | 'cvSteps.addLanguage'
  | 'cvSteps.jobTitle'
  | 'cvSteps.company'
  | 'cvSteps.location'
  | 'cvSteps.startDate'
  | 'cvSteps.endDate'
  | 'cvSteps.current'
  | 'cvSteps.description'
  | 'cvSteps.school'
  | 'cvSteps.degree'
  | 'cvSteps.field'
  | 'cvSteps.language'
  | 'cvSteps.proficiency'
  | 'cvSteps.generateBio'
  | 'cvSteps.generatingBio'
  | 'cvSteps.bioGenerated'
  | 'cvSteps.recordVideo'
  | 'cvSteps.uploadVideo'
  | 'cvSteps.optional'
  | 'cvSteps.question'
  | 'cvSteps.answer'
  | 'cvSteps.reviewInfo'
  | 'cvSteps.publish'
  | 'cvSteps.saveAsDraft'
  | 'cvSteps.congratulations'
  | 'cvSteps.resumeCreated'
  | 'cvSteps.viewResume'
  | 'cvSteps.createAnother'
  | 'cvSteps.continue'
  | 'cvSteps.back'
  | 'cvSteps.skip'
  // Company Profile (additional)
  | 'companyProfile.namePlaceholder'
  | 'companyProfile.websitePlaceholder'
  | 'companyProfile.descriptionPlaceholder'
  | 'companyProfile.visionPlaceholder'
  | 'companyProfile.addressPlaceholder'
  | 'companyProfile.contactPlaceholder'
  | 'companyProfile.videoSelected'
  | 'companyProfile.permissionNeeded'
  | 'companyProfile.permissionRequired'
  | 'companyProfile.photoPermission'
  | 'companyProfile.logoPermission'
  | 'companyProfile.videoPermission'
  | 'companyProfile.saveFailed'
  | 'companyProfile.nameRequired'
  | 'companyProfile.logoUploadFailed'
  | 'companyProfile.incompleteTitle'
  | 'companyProfile.incompleteMessage'
  | 'companyProfile.setupNow'
  | 'companyProfile.later'
  | 'companyProfile.requiredTitle'
  | 'companyProfile.requiredMessage'
  | 'companyProfile.fillNow'
  // Candidate Profile (additional)
  | 'candidateProfile.namePlaceholder'
  | 'candidateProfile.titlePlaceholder'
  | 'candidateProfile.bioPlaceholder'
  | 'candidateProfile.skillsPlaceholder'
  | 'candidateProfile.educationPlaceholder'
  | 'candidateProfile.experiencePlaceholder'
  | 'candidateProfile.languagesPlaceholder'
  | 'candidateProfile.videoSelected'
  | 'candidateProfile.permissionNeeded'
  | 'candidateProfile.permissionRequired'
  | 'candidateProfile.photoPermission'
  | 'candidateProfile.videoPermission'
  | 'candidateProfile.saveFailed'
  | 'candidateProfile.nameRequired'
  | 'candidateProfile.videoReady'
  | 'candidateProfile.videoUploadFailed'
  | 'candidateProfile.compressing'
  | 'candidateProfile.compressingHint'
  | 'candidateProfile.uploadingHint'
  | 'candidateProfile.recordVideo'
  | 'candidateProfile.selectVideoOption'
  // Company Profile
  | 'companyProfile.recordVideo'
  | 'companyProfile.selectVideoOption'
  // My Account
  | 'myAccount.fullName'
  | 'myAccount.accountType'
  | 'myAccount.email'
  | 'myAccount.phone'
  | 'myAccount.address'
  | 'myAccount.notSet'
  | 'myAccount.edit'
  | 'myAccount.enterValue'
  | 'myAccount.permissionNeeded'
  | 'myAccount.photoPermission'
  | 'myAccount.photoUpdated'
  | 'myAccount.photoFailed'
  | 'myAccount.updateFailed'
  | 'myAccount.changePassword'
  // Change Password
  | 'changePassword.title'
  | 'changePassword.currentPassword'
  | 'changePassword.newPassword'
  | 'changePassword.confirmPassword'
  | 'changePassword.success'
  | 'changePassword.errorEmpty'
  | 'changePassword.errorMismatch'
  | 'changePassword.errorComplexity'
  | 'changePassword.errorCurrentPassword'
  | 'changePassword.errorNetwork'
  | 'changePassword.saving'
  // Settings
  | 'settings.title'
  | 'settings.notifications'
  | 'settings.allowCommunications'
  | 'settings.email'
  | 'settings.notifyProfileViews'
  | 'settings.notifyNewJobs'
  | 'settings.savedApplied'
  | 'settings.autoPlayVideos'
  | 'settings.neverAutoPlay'
  | 'settings.wifiOnly'
  | 'settings.mobileAndWifi'
  | 'settings.visualEffects'
  | 'settings.blurEffect'
  | 'settings.blurEffectDescription'
  // Dropdown
  | 'dropdown.allWorkTypes'
  | 'dropdown.allLocations'
  | 'dropdown.searchCity'
  // Common (additional)
  | 'common.saveChanges'
  | 'common.ok'
  | 'common.notice'
  // Job Details Page
  | 'job.location'
  | 'job.jobType'
  | 'job.remoteType'
  | 'job.salary'
  | 'job.description'
  | 'job.requiredSkills'
  | 'job.experienceRequired'
  | 'job.aboutCompany'
  | 'job.applyNow'
  | 'job.edit'
  | 'job.editJobOffer'
  | 'job.workLocationType'
  | 'job.title'
  | 'job.details'
  | 'job.onlyCandidatesCanApply'
  // My Skill
  | 'skill.chatMe'
  | 'skill.skillType'
  | 'skill.skillDescription'
  | 'skill.workPreference'
  | 'skill.workExperience'
  | 'skill.viewProfile'
  | 'skill.mySkill'
  | 'skill.skillEditor'
  | 'skill.recordVideo'
  | 'skill.uploadVideo'
  | 'skill.skillTitle'
  | 'skill.skillCategory'
  | 'skill.skillLevel'
  | 'skill.tags'
  | 'skill.location'
  | 'skill.saveChanges'
  | 'skill.deleteConfirm'
  | 'skill.deleteConfirmMessage'
  | 'skill.editSkill'
  | 'skill.newVideoSelected'
  // Filter - Favorites/Bookmarks
  | 'filter.favoritesOnly'
  | 'filter.bookmarksOnly'
  // Salary Period Display
  | 'salary.perHour'
  | 'salary.perWeek'
  | 'salary.perMonth'
  | 'salary.perYear'
  // Countries
  | 'country.canada'
  | 'country.usa'
  // Cities - Canada
  | 'city.toronto'
  | 'city.montreal'
  | 'city.vancouver'
  | 'city.calgary'
  | 'city.ottawa'
  | 'city.edmonton'
  | 'city.winnipeg'
  | 'city.quebecCity'
  | 'city.halifax'
  | 'city.victoria'
  // Cities - USA
  | 'city.newYork'
  | 'city.sanFrancisco'
  | 'city.losAngeles'
  | 'city.chicago'
  | 'city.boston'
  | 'city.seattle'
  | 'city.austin'
  | 'city.denver'
  | 'city.miami'
  | 'city.atlanta'
  // Job Detail Tabs
  | 'jobDetail.jobOffer'
  | 'jobDetail.comments'
  // Search Placeholder
  | 'search.placeholder'
  // Auth Buttons
  | 'auth.loginButton'
  | 'auth.signUpButton'
  // Badge Labels
  | 'badge.candidate'
  | 'badge.skills'
  // Work Location Types (for job cards)
  | 'workLocation.remote'
  | 'workLocation.hybrid'
  | 'workLocation.onsite'
  // Login Page
  | 'login.title'
  | 'login.emailPlaceholder'
  | 'login.passwordPlaceholder'
  | 'login.forgotPassword'
  | 'login.loginWithEmail'
  | 'login.loggingIn'
  | 'login.continueWithGoogle'
  | 'login.signingIn'
  | 'login.dontHaveAccount'
  | 'login.register'
  | 'login.welcomeTitle'
  | 'login.welcomeSubtitle'
  | 'login.findJob'
  | 'login.findJobDesc'
  | 'login.hireTalent'
  | 'login.hireTalentDesc'
  | 'login.cancel'
  // Register Page
  | 'register.title'
  | 'register.emailPlaceholder'
  | 'register.passwordPlaceholder'
  | 'register.selectRole'
  | 'register.recruiter'
  | 'register.candidate'
  | 'register.createAccount'
  | 'register.creatingAccount'
  | 'register.signUpWithGoogle'
  | 'register.signingUp'
  | 'register.alreadyHaveAccount'
  | 'register.login'
  // Login/Register Errors
  | 'auth.error.emailRequired'
  | 'auth.error.emailInvalid'
  | 'auth.error.passwordRequired'
  | 'auth.error.passwordMinLength'
  | 'auth.error.passwordComplexity'
  | 'auth.error.emailNotRegistered'
  | 'auth.error.emailAlreadyRegistered'
  | 'auth.error.incorrectPassword'
  | 'auth.error.databaseError';

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    // Tabs
    'tab.home': 'Home',
    'tab.myJobs': 'My Jobs',
    'tab.myOffers': 'My Offers',
    'tab.messages': 'Messages',
    'tab.profile': 'Profile',
    'tab.courses': 'Courses',
    'tab.profiles': 'Profiles',
    'tab.post': 'Post',
    // Courses
    'courses.chapters': 'chapters',
    'courses.lessons': 'lessons',
    'courses.empty': 'No courses available yet',
    'courses.publish': 'Publish',
    'courses.searchPlaceholder': 'Search courses...',
    'courses.loginToWatch': 'Login to watch courses',
    'courses.filter.all': 'All',
    'courses.filter.free': 'Free',
    'courses.filter.paid': 'Paid',
    'courses.category.all': 'All',
    'courses.category.interview': 'Interview',
    'courses.category.skills': 'Skills',
    'courses.category.career': 'Career',
    'courses.view.all': 'All Courses',
    'courses.view.favorites': 'Favorites',
    'courses.view.purchased': 'Purchased',
    // Profile Menu
    'profile.dashboard': 'Dashboard',
    'profile.myAccount': 'My Account',
    'profile.settings': 'Settings',
    'profile.themeMode': 'Theme Mode',
    'profile.plans': 'Plans',
    'profile.termsOfUse': 'Terms of Use',
    'profile.confidentiality': 'Confidentiality',
    'profile.language': 'Language',
    'profile.logout': 'Logout',
    'profile.companyProfile': 'Company Profile',
    'profile.candidateProfile': 'Candidate Profile',
    'profile.loginRequired': 'Login to view your profile',
    'profile.loginSubtitle': 'Sign in to access your account settings',
    // Profiles
    'profiles.mySkills': 'My Skills',
    'profiles.myCompanies': 'My Companies',
    'profiles.noSkills': 'No skills videos yet',
    'profiles.noCompanies': 'No company videos yet',
    'profiles.noVideos': 'No videos available',
    'profiles.loginToView': 'Login to view your videos',
    'profiles.loginRequired': 'Please login to view',
    'profiles.searchPlaceholder': 'Search your videos...',
    // Theme
    'theme.option.auto': 'Auto (Follow system)',
    'theme.option.light': 'Bright (Light)',
    'theme.option.dark': 'Dark',
    // Common
    'common.back': 'Back',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.continue': 'Continue',
    'common.skip': 'Skip',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.apply': 'Apply',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.loading': 'Loading...',
    'common.uploading': 'Uploading',
    'common.success': 'Success',
    'common.error': 'Error',
    'common.confirm': 'Confirm',
    'common.login': 'Log In',
    'common.signUp': 'Sign Up',
    'common.loginRequired': 'Login Required',
    'common.loginToUseFeature': 'Please log in to use this feature',
    'common.loginToSave': 'Please log in to save jobs',
    'common.loginToComment': 'Please log in to comment',
    'common.loginToShare': 'Please log in to share',
    'common.loginToApply': 'Please log in to apply for jobs',
    'common.loginToChat': 'Please log in to chat',
    // Auth
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.signUp': 'Sign Up',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.passwordMin': 'Password (min 6 characters)',
    'auth.selectRole': 'Select your role',
    'auth.recruiter': 'Recruiter',
    'auth.candidate': 'Candidate',
    'auth.googleLogin': 'Continue with Google',
    'auth.alreadyHaveAccount': 'Already have an account?',
    'auth.dontHaveAccount': "Don't have an account?",
    'auth.loginPrompt': 'Log In',
    'auth.signUpPrompt': 'Sign Up',
    // Auth Errors
    'auth.error.emailRequired': 'Email is required',
    'auth.error.emailInvalid': 'Please enter a valid email address',
    'auth.error.passwordRequired': 'Password is required',
    'auth.error.passwordMin': 'Password must be at least 6 characters',
    'auth.error.emailNotRegistered': 'This email is not registered. Please sign up.',
    'auth.error.emailAlreadyRegistered': 'This email is already registered. Please login.',
    'auth.error.incorrectPassword': 'Incorrect password. Please try again.',
    'auth.error.databaseError': 'Database connection error. Please try again later.',
    // Plans
    'plans.title': 'Choose Your Plan',
    'plans.subtitle': 'Select the plan that best fits your needs',
    'plans.currentPlan': 'Current Plan',
    'plans.free.name': 'Free Plan',
    'plans.free.price': 'Free',
    'plans.free.description': 'Best for new users exploring the platform.',
    'plans.free.feature1': 'Create and upload video Job Offers / Résumés',
    'plans.free.feature2': 'Basic job browsing & applications',
    'plans.free.feature3': 'Standard recommendations',
    'plans.free.feature4': 'Basic profile visibility',
    'plans.free.feature5': 'Limited AI assistance preview',
    'plans.plus.name': 'JobUmi Plus Plan',
    'plans.plus.price': 'CAD 9.99/month',
    'plans.plus.description': 'For active job seekers who want stronger visibility and smarter tools.',
    'plans.plus.feature1': 'Everything in Free Plan',
    'plans.plus.feature2': 'Unlimited AI Script Generation',
    'plans.plus.feature3': 'Job Search Data Report',
    'plans.plus.feature4': 'Exposure Boost (3/month)',
    'plans.premium.name': 'JobUmi Premium Plan',
    'plans.premium.price': 'CAD 14.99/month',
    'plans.premium.description': 'For serious candidates competing for higher-quality opportunities.',
    'plans.premium.feature1': 'Everything in JobUmi Plus',
    'plans.premium.feature2': 'AI Video Analysis & Suggestions',
    'plans.premium.feature3': '3 Mock Interviews per Month',
    'plans.premium.feature4': 'Access to All Video Courses',
    'plans.plan': 'Plan',
    'plans.upgrade': 'Upgrade',
    'plans.subscribe': 'Subscribe',
    'plans.alreadySubscribed': 'Already Subscribed',
    'plans.alreadySubscribedMessage': 'You are already on this plan.',
    'plans.confirmUpgrade': 'Confirm Upgrade',
    'plans.confirmDowngrade': 'Confirm Downgrade',
    'plans.confirmSubscribe': 'Confirm Subscription',
    'plans.upgradeMessage': 'You will be charged',
    'plans.downgradeMessage': 'Your plan will be downgraded immediately. No refund will be issued.',
    'plans.subscribeMessage': 'You will be charged',
    'plans.forUpgrade': 'for this upgrade',
    'plans.upgradeSuccess': 'Upgrade Successful',
    'plans.upgradedTo': 'You have been upgraded to',
    'plans.upgradeCost': 'Upgrade cost',
    'plans.downgradeSuccess': 'Downgrade Successful',
    'plans.downgradedTo': 'You have been downgraded to',
    'plans.subscribeSuccess': 'Subscription Successful',
    'plans.subscribedTo': 'You are now subscribed to',
    'plans.cancelTitle': 'Cancel Subscription',
    'plans.cancelMessage': 'Are you sure you want to cancel? You will still have access until your subscription expires.',
    'plans.confirmCancel': 'Yes, Cancel',
    'plans.cancelSuccess': 'Subscription Canceled',
    'plans.cancelSuccessMessage': 'Your subscription has been canceled. You can still use it until the expiration date.',
    'plans.cancelSubscription': 'Cancel Subscription',
    'plans.resumeSubscription': 'Resume Subscription',
    'plans.resumeTitle': 'Resume Subscription',
    'plans.resumeMessage': 'Would you like to resume your subscription? Your plan will auto-renew on the expiration date.',
    'plans.confirmResume': 'Yes, Resume',
    'plans.resumeSuccess': 'Subscription Resumed',
    'plans.resumeSuccessMessage': 'Your subscription has been resumed and will auto-renew.',
    'plans.renewsOn': 'Renews on',
    'plans.expiresOn': 'Expires on',
    'plans.noSubscription': 'No active subscription',
    'plans.bonusCredits': 'Bonus credits',
    // Credits
    'credits.balance': 'Credits',
    'credits.credits': 'credits',
    'credits.useForAI': 'Use for AI features',
    'credits.insufficientTitle': 'Insufficient Credits',
    'credits.insufficientMessage': 'You need',
    'credits.toUseFeature': 'to use this feature',
    'credits.currentBalance': 'Current balance',
    'credits.buyCredits': 'Buy Credits',
    'credits.demoTitle': 'Demo Mode',
    'credits.demoMessage': 'Credit purchase will be available soon. Contact support for more credits.',
    'credits.consumeError': 'Failed to consume credits. Please try again.',
    // Subscription Feature Gates
    'subscription.featureLockedTitle': 'Feature Locked',
    'subscription.featureLockedMessage': 'Upgrade your plan to access this feature.',
    'subscription.upgradePlan': 'Upgrade Plan',
    // Company Profile
    'companyProfile.title': 'Company Profile',
    'companyProfile.subtitle': 'Manage your company information',
    'companyProfile.logo': 'Company Logo',
    'companyProfile.name': 'Company Name',
    'companyProfile.website': 'Company Website',
    'companyProfile.description': 'Company Description',
    'companyProfile.vision': 'Company Vision',
    'companyProfile.address': 'Company Address',
    'companyProfile.contact': 'Company Contact',
    'companyProfile.video': 'Company Video',
    'companyProfile.uploadLogo': 'Upload Logo',
    'companyProfile.uploadVideo': 'Upload Video',
    'companyProfile.saveSuccess': 'Company profile saved successfully!',
    'companyProfile.videoReady': 'Video Ready to Upload',
    'companyProfile.videoUploadFailed': 'Failed to upload video. Please try again.',
    // Candidate Profile
    'candidateProfile.title': 'Candidate Profile',
    'candidateProfile.subtitle': 'Manage your professional profile',
    'candidateProfile.photo': 'Candidate Photo',
    'candidateProfile.name': 'Candidate Name',
    'candidateProfile.title_field': 'Candidate Title',
    'candidateProfile.bio': 'Bio',
    'candidateProfile.skills': 'Skills',
    'candidateProfile.education': 'Education',
    'candidateProfile.experience': 'Experience',
    'candidateProfile.languages': 'Languages',
    'candidateProfile.video': 'Candidate Video',
    'candidateProfile.uploadPhoto': 'Upload Photo',
    'candidateProfile.uploadVideo': 'Upload Video',
    'candidateProfile.saveSuccess': 'Candidate profile saved successfully!',
    // Home/Feed
    'home.searchPlaceholder': 'Search jobs...',
    'home.filterButton': 'Filter',
    'home.loginPrompt': 'Login to view jobs',
    'home.loginSubtitle': 'Sign in to browse job opportunities',
    'home.loginButton': 'Log In',
    'home.signUpButton': 'Sign Up',
    // Filters
    'filter.title': 'Job Filters',
    'filter.videoType': 'Video Type',
    'filter.allVideos': 'All Videos',
    'filter.jobOffers': 'Job Offers Only',
    'filter.candidateVideos': 'Candidate Videos Only',
    'filter.jobType': 'Job Type',
    'filter.contractType': 'Contract Type',
    'filter.workLocation': 'Work Location Type',
    'filter.salary': 'Salary',
    'filter.salaryPeriod': 'Salary Period',
    'filter.languages': 'Languages',
    'filter.otherPreferences': 'Other Preferences',
    'filter.dailyNotification': 'Daily Notification',
    'filter.dailyNotificationDesc': 'Receive a daily notification based on your search criteria',
    'filter.reset': 'Reset',
    'filter.apply': 'Apply Filters',
    'filter.saveFilters': 'Save Filters',
    'filter.allWorkTypes': 'All Work Types',
    'filter.allLocations': 'All Locations',
    'filter.fullTime': 'Full-time',
    'filter.partTime': 'Part-time',
    'filter.consultant': 'Consultant',
    'filter.intern': 'Intern',
    'filter.permanent': 'Permanent',
    'filter.temporary': 'Temporary',
    'filter.freelance': 'Freelance',
    'filter.onSite': 'On-site',
    'filter.remote': 'Remote',
    'filter.hybrid': 'Hybrid',
    'filter.perHour': 'Per Hour',
    'filter.perDay': 'Per Day',
    'filter.perMonth': 'Per Month',
    'filter.perYear': 'Per Year',
    // My Jobs/Offers
    'myJobs.title': 'My Jobs',
    'myJobs.loginPrompt': 'Login to view your jobs',
    'myJobs.noJobs': 'No jobs found',
    'myJobs.openToApply': 'Open to Apply',
    'myJobs.edit': 'Edit',
    'myJobs.delete': 'Delete',
    'myJobs.myApplications': 'My Applications',
    'myJobs.myResumes': 'My Resumes',
    // Messages
    'messages.title': 'Messages',
    'messages.loginPrompt': 'Login to view messages',
    'messages.noMessages': 'No messages',
    'messages.loginRequired': 'Login to view messages',
    'messages.loginSubtitle': 'Sign in to access your conversations',
    'messages.noMessagesSubtitle': 'Start connecting with recruiters or candidates',
    'messages.userNotAvailable': 'User not available',
    'messages.chatNotConnected': 'Chat not connected. Please try again.',
    'messages.failedToCreateChat': 'Failed to create chat. Please try again.',
    'myJobs.loginRequired': 'Login to view your jobs',
    'myJobs.loginSubtitle': 'Sign in to access your saved and applied jobs',
    // Contacts
    'contacts.userNotAvailable': 'User not available',
    'contacts.addedSuccessfully': 'Contact added successfully',
    'contacts.alreadyExists': 'Contact already exists',
    'contacts.failedToAdd': 'Failed to add contact',
    // Common (info)
    'common.info': 'Info',
    // Chat
    'chat.deleteChat': 'Delete Chat',
    'chat.deleteChatConfirm': 'Are you sure you want to delete this chat? This action cannot be undone.',
    'chat.deleteError': 'Failed to delete chat',
    'chat.pin': 'Pin',
    'chat.unpin': 'Unpin',
    // Post
    'post.title': 'Post',
    'post.loginPrompt': 'Please login to post',
    'post.loginRequired': 'Login to post Offers / Résumés',
    'post.loginSubtitle': 'Sign in to create your profile or post job offers',
    'post.record': 'Record Video',
    'post.upload': 'Upload Video',
    'post.continue': 'Continue',
    'post.skip': 'Skip',
    'post.publish': 'Publish',
    'post.saveAsDraft': 'Save as Draft',
    'post.whatToCreate': 'What would you like to create?',
    'post.selectOption': 'Select an option to get started',
    'post.postJobOffer': 'Post Job Offer',
    'post.postJobOfferDesc': 'Create a video job offer to attract the best candidates',
    'post.postVideoContent': 'Post Video Content',
    'post.postVideoContentRecruiter': 'My Company',
    'post.postVideoContentCandidate': 'My Skills',
    'post.postVideoContentRecruiterDesc': 'Share company culture, tips, or industry insights',
    'post.postVideoContentCandidateDesc': 'Showcase your skills, projects, or career journey',
    'post.addCV': 'Add CV / Resume',
    'post.addCVDesc': 'Upload your CV and let AI create your professional profile',
    'post.uploadVideo': 'Upload Video',
    'post.reuploadVideo': 'Re-upload Video',
    'post.recordAgain': 'Record Again',
    'post.recordVideoOffer': 'Record Video Offer',
    'post.recordVideoOfferDesc': 'Create a short video to introduce your job offer (max 60 seconds)',
    'post.pickAFrame': 'Pick a frame',
    'post.captureThisFrame': 'Capture this frame',
    'post.firstFrame': 'First Frame',
    'post.uploadCover': 'Upload Cover',
    'post.noCoverSelected': 'No cover selected',
    // Applicants
    'applicants.title': 'Applicants',
    'applicants.count': '{count} applicants',
    'applicants.noApplicants': 'No applicants yet',
    'applicants.name': 'Name',
    'applicants.appliedDate': 'Applied',
    'applicants.matchScore': 'AI Match Score',
    'applicants.resumeDetail': 'Resume Detail',
    'applicants.resumeVideo': 'Resume Video',
    'applicants.resumeText': 'Resume Text',
    'applicants.viewCount': 'View Count',
    'applicants.viewDuration': 'View Duration',
    'applicants.viewProfile': 'View Profile',
    'applicants.reject': 'Reject',
    'applicants.approve': 'Approve',
    'applicants.message': 'Message',
    'applicants.addFriend': 'Add Friend',
    // CV & Resume
    'cv.uploadTitle': 'Upload CV',
    'cv.uploadSubtitle': 'Upload your CV and let AI analyze it to create your professional profile',
    'cv.tapToUpload': 'Tap to upload your CV',
    'cv.supportedFormats': 'Supported format: PDF',
    'cv.changeFile': 'Change file',
    'cv.analyzingCV': 'Analyzing your CV...',
    'cv.analyzeCV': 'Analyze CV',
    'cv.skipUpload': 'Skip',
    'cv.tips': 'Tips',
    'cv.tip1': 'Make sure your CV is up to date',
    'cv.tip2': 'Include your contact information',
    'cv.tip3': 'Highlight your key skills and experience',
    'cv.noFileSelected': 'No file selected',
    'cv.pleaseUploadCV': 'Please upload your CV to continue',
    'cv.analysisComplete': 'CV analysis complete! Review and edit your profile.',
    // My Jobs
    'myJobs.applications': 'Applications',
    'myJobs.resumes': 'Resumes',
    'myJobs.mySkills': 'Skills',
    'myJobs.offers': 'Offers',
    'myJobs.company': 'Company',
    'myJobs.candidates': 'Candidates',
    'myJobs.noApplications': 'No applications yet',
    'myJobs.noResumes': 'No resumes yet',
    'myJobs.noSkillsVideos': 'No skills videos yet',
    'myJobs.noCompanyVideos': 'No company videos yet',
    'myJobs.noCandidates': 'No candidates yet',
    'myJobs.createResume': 'Create Resume',
    'myJobs.createSkillsVideo': 'Create Skills Video',
    'myJobs.createCompanyVideo': 'Create Company Video',
    'myJobs.searchCandidates': 'Search by name, education, skills...',
    'myJobs.appliedPosition': 'Applied Position',
    'myJobs.aiMatchScore': 'AI Match',
    // Company detail
    'company.visitCompany': 'Visit Company',
    'company.recruiterProfile': 'Recruiter Profile',
    'company.jobOffers': 'Job Offers',
    'company.companyVideos': 'Company Videos',
    'company.noVideosYet': 'No videos yet',
    'company.deleteConfirmTitle': 'Delete Company Video?',
    'company.deleteConfirmMessage': 'This will permanently delete this company video and all associated data. This action cannot be undone.',
    'company.deleted': 'Company video deleted',
    'company.deleteError': 'Failed to delete. Please try again.',
    // Apply
    'apply.title': 'Apply for Job',
    'apply.selectResume': 'Select a resume to apply',
    'apply.noResumesAvailable': 'No resumes available',
    'apply.createResumeFirst': 'Please create a resume first',
    'apply.submit': 'Submit Application',
    'apply.applicationSubmitted': 'Application submitted successfully!',
    'apply.screeningQuestions': 'Screening Questions',
    'apply.screeningQuestionsHint': 'Please answer the following questions from the recruiter',
    'apply.yourAnswer': 'Your answer...',
    'apply.pleaseAnswerAllQuestions': 'Please answer all screening questions',
    // CV Steps
    'cvSteps.experience': 'Work Experience',
    'cvSteps.education': 'Education',
    'cvSteps.languages': 'Languages',
    'cvSteps.bio': 'Bio',
    'cvSteps.video': 'Video',
    'cvSteps.questions': 'Questions',
    'cvSteps.verification': 'Verification',
    'cvSteps.finish': 'Finish',
    'cvSteps.addExperience': 'Add Experience',
    'cvSteps.addEducation': 'Add Education',
    'cvSteps.addLanguage': 'Add Language',
    'cvSteps.jobTitle': 'Job Title',
    'cvSteps.company': 'Company',
    'cvSteps.location': 'Location',
    'cvSteps.startDate': 'Start Date',
    'cvSteps.endDate': 'End Date',
    'cvSteps.current': 'I currently work here',
    'cvSteps.description': 'Description',
    'cvSteps.school': 'School',
    'cvSteps.degree': 'Degree',
    'cvSteps.field': 'Field of Study',
    'cvSteps.language': 'Language',
    'cvSteps.proficiency': 'Proficiency',
    'cvSteps.generateBio': 'Generate AI Bio',
    'cvSteps.generatingBio': 'Generating bio...',
    'cvSteps.bioGenerated': 'Bio generated successfully!',
    'cvSteps.recordVideo': 'Record Video',
    'cvSteps.uploadVideo': 'Upload Video',
    'cvSteps.optional': 'Optional',
    'cvSteps.question': 'Question',
    'cvSteps.answer': 'Answer',
    'cvSteps.reviewInfo': 'Review your information',
    'cvSteps.publish': 'Publish Resume',
    'cvSteps.saveAsDraft': 'Save as Draft',
    'cvSteps.congratulations': 'Congratulations!',
    'cvSteps.resumeCreated': 'Your resume has been created successfully',
    'cvSteps.viewResume': 'View Resume',
    'cvSteps.createAnother': 'Create Another',
    'cvSteps.continue': 'Continue',
    'cvSteps.back': 'Back',
    'cvSteps.skip': 'Skip',
    // Company Profile (additional)
    'companyProfile.namePlaceholder': 'e.g. Tech Corp Inc.',
    'companyProfile.websitePlaceholder': 'e.g. https://techcorp.com',
    'companyProfile.descriptionPlaceholder': 'Tell candidates about your company...',
    'companyProfile.visionPlaceholder': 'Share your company vision and mission...',
    'companyProfile.addressPlaceholder': 'e.g. 123 Main St, Toronto, ON',
    'companyProfile.contactPlaceholder': 'e.g. contact@techcorp.com or +1 234 567 8900',
    'companyProfile.videoSelected': 'Video Selected',
    'companyProfile.permissionNeeded': 'Permission needed',
    'companyProfile.permissionRequired': 'Permission required',
    'companyProfile.photoPermission': 'Photo library permission is required',
    'companyProfile.logoPermission': 'Photo library permission is required to upload logo',
    'companyProfile.videoPermission': 'Video library permission is required',
    'companyProfile.saveFailed': 'Failed to save company profile',
    'companyProfile.nameRequired': 'Company name is required',
    'companyProfile.logoUploadFailed': 'Failed to upload logo. Please try again.',
    'companyProfile.incompleteTitle': 'Complete Company Profile',
    'companyProfile.incompleteMessage': 'Your job offer has been published! To make it more attractive to candidates, please complete your company profile.',
    'companyProfile.setupNow': 'Set Up Now',
    'companyProfile.later': 'Later',
    'companyProfile.requiredTitle': 'Company Profile Required',
    'companyProfile.requiredMessage': 'Please complete your company profile before posting job offers or company videos.',
    'companyProfile.fillNow': 'Fill Now',
    // Candidate Profile (additional)
    'candidateProfile.namePlaceholder': 'e.g. John Doe',
    'candidateProfile.titlePlaceholder': 'e.g. Software Engineer',
    'candidateProfile.bioPlaceholder': 'Tell recruiters about yourself...',
    'candidateProfile.skillsPlaceholder': 'e.g. JavaScript, React, Node.js',
    'candidateProfile.educationPlaceholder': 'e.g. Bachelor in Computer Science',
    'candidateProfile.experiencePlaceholder': 'e.g. 5 years in software development',
    'candidateProfile.languagesPlaceholder': 'e.g. English, French, Spanish',
    'candidateProfile.videoSelected': 'Video Selected',
    'candidateProfile.permissionNeeded': 'Permission needed',
    'candidateProfile.permissionRequired': 'Permission required',
    'candidateProfile.photoPermission': 'Photo library permission is required',
    'candidateProfile.videoPermission': 'Video library permission is required',
    'candidateProfile.saveFailed': 'Failed to save candidate profile',
    'candidateProfile.nameRequired': 'Name is required',
    'candidateProfile.videoReady': 'Video Ready to Upload',
    'candidateProfile.videoUploadFailed': 'Failed to upload video. Please try again.',
    'candidateProfile.compressing': 'Compressing',
    'candidateProfile.compressingHint': 'Optimizing video quality and size...',
    'candidateProfile.uploadingHint': 'Uploading to cloud storage...',
    'candidateProfile.recordVideo': 'Record Video',
    'candidateProfile.selectVideoOption': 'Add Video',
    // Company Profile
    'companyProfile.recordVideo': 'Record Video',
    'companyProfile.selectVideoOption': 'Add Video',
    // My Account
    'myAccount.fullName': 'Full name',
    'myAccount.accountType': 'Account type',
    'myAccount.email': 'Email address',
    'myAccount.phone': 'Phone number',
    'myAccount.address': 'Address',
    'myAccount.notSet': 'Not set',
    'myAccount.edit': 'Edit',
    'myAccount.enterValue': 'Enter value',
    'myAccount.permissionNeeded': 'Permission needed',
    'myAccount.photoPermission': 'Photo library permission is required',
    'myAccount.photoUpdated': 'Profile photo updated',
    'myAccount.photoFailed': 'Failed to update profile photo',
    'myAccount.updateFailed': 'Failed to update profile',
    'myAccount.changePassword': 'Change Password',
    // Change Password
    'changePassword.title': 'Change Password',
    'changePassword.currentPassword': 'Enter Current Password',
    'changePassword.newPassword': 'Enter New Password',
    'changePassword.confirmPassword': 'Confirm New Password',
    'changePassword.success': 'Password changed successfully',
    'changePassword.errorEmpty': 'All fields are required',
    'changePassword.errorMismatch': 'New passwords do not match',
    'changePassword.errorComplexity': 'Password must be at least 8 characters and contain at least 2 of: letters, numbers, special characters',
    'changePassword.errorCurrentPassword': 'Current password is incorrect',
    'changePassword.errorNetwork': 'Network error. Please try again later',
    'changePassword.saving': 'Saving...',
    // Settings
    'settings.title': 'Settings',
    'settings.notifications': 'Notifications',
    'settings.allowCommunications': 'Allow communications by',
    'settings.email': 'Email',
    'settings.notifyProfileViews': 'Notify me when a recruiter has viewed my profile',
    'settings.notifyNewJobs': 'Allow notifications for new job offers',
    'settings.savedApplied': 'Saved and applied job offers',
    'settings.autoPlayVideos': 'Auto-play videos',
    'settings.neverAutoPlay': 'Never start videos automatically',
    'settings.wifiOnly': 'Wi-Fi connection only',
    'settings.mobileAndWifi': 'With mobile data and Wi-Fi connections',
    'settings.visualEffects': 'Visual Effects',
    'settings.blurEffect': 'Blur Effect',
    'settings.blurEffectDescription': 'Show blur effect on fullscreen video overlay',
    // Dropdown
    'dropdown.allWorkTypes': 'All Work Types',
    'dropdown.allLocations': 'All Locations',
    'dropdown.searchCity': 'Search city...',
    // Common (additional)
    'common.saveChanges': 'Save Changes',
    'common.ok': 'OK',
    'common.notice': 'Notice',
    // Job Details Page
    'job.location': 'Location',
    'job.jobType': 'Job Type',
    'job.remoteType': 'Remote Type',
    'job.salary': 'Salary',
    'job.description': 'Job Description',
    'job.requiredSkills': 'Required Skills',
    'job.experienceRequired': 'Experience Required',
    'job.aboutCompany': 'About the Company',
    'job.applyNow': 'Apply Now',
    'job.edit': 'Edit',
    'job.editJobOffer': 'Edit Job Offer',
    'job.workLocationType': 'Work Location',
    'job.title': 'Job Title',
    'job.details': 'Job Details',
    'job.onlyCandidatesCanApply': 'Only candidates can apply for jobs',
    // My Skill
    'skill.chatMe': 'Chat Me',
    'skill.skillType': 'Skill Type',
    'skill.skillDescription': 'Skill Description',
    'skill.workPreference': 'Work Preference',
    'skill.workExperience': 'Work Experience',
    'skill.viewProfile': 'View Profile',
    'skill.mySkill': 'My Skill',
    'skill.skillEditor': 'Skill Editor',
    'skill.recordVideo': 'Record Video',
    'skill.uploadVideo': 'Upload Video',
    'skill.skillTitle': 'Skill Title',
    'skill.skillCategory': 'Skill Category',
    'skill.skillLevel': 'Skill Level',
    'skill.tags': 'Tags',
    'skill.location': 'Location',
    'skill.saveChanges': 'Save Changes',
    'skill.deleteConfirm': 'Confirm Delete',
    'skill.deleteConfirmMessage': 'Are you sure you want to delete this skill video? This action cannot be undone.',
    'skill.editSkill': 'Edit Skill',
    'skill.newVideoSelected': 'New video selected',
    // Filter - Favorites/Bookmarks
    'filter.favoritesOnly': 'Favorites Only',
    'filter.bookmarksOnly': 'Bookmarks Only',
    // Salary Period Display
    'salary.perHour': 'Hour',
    'salary.perWeek': 'Week',
    'salary.perMonth': 'Month',
    'salary.perYear': 'Year',
    // Countries
    'country.canada': 'Canada',
    'country.usa': 'USA',
    // Cities - Canada
    'city.toronto': 'Toronto',
    'city.montreal': 'Montreal',
    'city.vancouver': 'Vancouver',
    'city.calgary': 'Calgary',
    'city.ottawa': 'Ottawa',
    'city.edmonton': 'Edmonton',
    'city.winnipeg': 'Winnipeg',
    'city.quebecCity': 'Quebec City',
    'city.halifax': 'Halifax',
    'city.victoria': 'Victoria',
    // Cities - USA
    'city.newYork': 'New York',
    'city.sanFrancisco': 'San Francisco',
    'city.losAngeles': 'Los Angeles',
    'city.chicago': 'Chicago',
    'city.boston': 'Boston',
    'city.seattle': 'Seattle',
    'city.austin': 'Austin',
    'city.denver': 'Denver',
    'city.miami': 'Miami',
    'city.atlanta': 'Atlanta',
    // Job Detail Tabs
    'jobDetail.jobOffer': 'Job Offer',
    'jobDetail.comments': 'Comments',
    // Search Placeholder
    'search.placeholder': 'Job title, keywords or company',
    // Auth Buttons
    'auth.loginButton': 'Login',
    'auth.signUpButton': 'Sign Up',
    // Badge Labels
    'badge.candidate': 'Candidate',
    'badge.skills': 'Skills',
    // Work Location Types
    'workLocation.remote': 'Remote',
    'workLocation.hybrid': 'Hybrid',
    'workLocation.onsite': 'On-site',
    // Login Page
    'login.title': 'Login',
    'login.emailPlaceholder': 'Email',
    'login.passwordPlaceholder': 'Password',
    'login.forgotPassword': 'Forgot Password?',
    'login.loginWithEmail': 'Login with Email',
    'login.loggingIn': 'Logging in...',
    'login.continueWithGoogle': 'Continue with Google',
    'login.signingIn': 'Signing in...',
    'login.dontHaveAccount': "Don't have an account?",
    'login.register': 'Register',
    'login.welcomeTitle': 'Welcome to JobUmi!',
    'login.welcomeSubtitle': "Please select how you'd like to use the app:",
    'login.findJob': 'Find a Job',
    'login.findJobDesc': "I'm looking for job opportunities",
    'login.hireTalent': 'Hire Talent',
    'login.hireTalentDesc': "I'm recruiting for my company",
    'login.cancel': 'Cancel',
    // Register Page
    'register.title': 'Register',
    'register.emailPlaceholder': 'Email',
    'register.passwordPlaceholder': 'Password (A-Z, a-z, 0-9)',
    'register.selectRole': 'Select your role',
    'register.recruiter': 'Recruiter',
    'register.candidate': 'Candidate',
    'register.createAccount': 'Create account',
    'register.creatingAccount': 'Creating account...',
    'register.signUpWithGoogle': 'Sign up with Google',
    'register.signingUp': 'Signing up...',
    'register.alreadyHaveAccount': 'Already have an account?',
    'register.login': 'Login',
    // Password Complexity Error
    'auth.error.passwordMinLength': 'Password must be at least 6 characters',
    'auth.error.passwordComplexity': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  },
  fr: {
    // Tabs
    'tab.home': 'Accueil',
    'tab.myJobs': 'Mes emplois',
    'tab.myOffers': 'Mes offres',
    'tab.messages': 'Messages',
    'tab.profile': 'Profil',
    'tab.courses': 'Cours',
    'tab.profiles': 'Profiles',
    'tab.post': 'Publier',
    // Courses
    'courses.chapters': 'chapitres',
    'courses.lessons': 'leçons',
    'courses.empty': 'Aucun cours disponible',
    'courses.publish': 'Publier',
    'courses.searchPlaceholder': 'Rechercher des cours...',
    'courses.loginToWatch': 'Connectez-vous pour regarder les cours',
    'courses.filter.all': 'Tous',
    'courses.filter.free': 'Gratuit',
    'courses.filter.paid': 'Payant',
    'courses.category.all': 'Tous',
    'courses.category.interview': 'Entretien',
    'courses.category.skills': 'Compétences',
    'courses.category.career': 'Carrière',
    'courses.view.all': 'Tous les cours',
    'courses.view.favorites': 'Favoris',
    'courses.view.purchased': 'Achetés',
    // Profile Menu
    'profile.dashboard': 'Tableau de bord',
    'profile.myAccount': 'Mon compte',
    'profile.settings': 'Paramètres',
    'profile.themeMode': 'Mode de thème',
    'profile.plans': 'Plans',
    'profile.termsOfUse': "Conditions d'utilisation",
    'profile.confidentiality': 'Confidentialité',
    'profile.language': 'Langue',
    'profile.logout': 'Déconnexion',
    'profile.companyProfile': 'Profil de l\'entreprise',
    'profile.candidateProfile': 'Profil du candidat',
    'profile.loginRequired': 'Veuillez vous connecter pour voir votre profil',
    'profile.loginSubtitle': 'Connectez-vous pour accéder aux paramètres de votre compte',
    // Profiles
    'profiles.mySkills': 'Mes compétences',
    'profiles.myCompanies': 'Mes entreprises',
    'profiles.noSkills': 'Aucune vidéo de compétence',
    'profiles.noCompanies': 'Aucune vidéo d\'entreprise',
    'profiles.noVideos': 'Aucune vidéo disponible',
    'profiles.loginToView': 'Connectez-vous pour voir vos vidéos',
    'profiles.loginRequired': 'Veuillez vous connecter pour voir',
    'profiles.searchPlaceholder': 'Rechercher vos vidéos...',
    // Theme
    'theme.option.auto': 'Suivre le système (Auto)',
    'theme.option.light': 'Clair (Light)',
    'theme.option.dark': 'Sombre',
    // Common
    'common.back': 'Retour',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.continue': 'Continuer',
    'common.skip': 'Passer',
    'common.edit': 'Modifier',
    'common.delete': 'Supprimer',
    'common.apply': 'Appliquer',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.loading': 'Chargement...',
    'common.uploading': 'Téléchargement',
    'common.success': 'Succès',
    'common.error': 'Erreur',
    'common.confirm': 'Confirmer',
    'common.login': 'Se connecter',
    'common.signUp': 'S\'inscrire',
    'common.loginRequired': 'Connexion requise',
    'common.loginToUseFeature': 'Veuillez vous connecter pour utiliser cette fonctionnalité',
    'common.loginToSave': 'Veuillez vous connecter pour enregistrer des emplois',
    'common.loginToComment': 'Veuillez vous connecter pour commenter',
    'common.loginToShare': 'Veuillez vous connecter pour partager',
    'common.loginToApply': 'Veuillez vous connecter pour postuler',
    'common.loginToChat': 'Veuillez vous connecter pour discuter',
    // Auth
    'auth.login': 'Connexion',
    'auth.register': 'S\'inscrire',
    'auth.signUp': 'Inscription',
    'auth.email': 'Email',
    'auth.password': 'Mot de passe',
    'auth.passwordMin': 'Mot de passe (min 6 caractères)',
    'auth.selectRole': 'Sélectionnez votre rôle',
    'auth.recruiter': 'Recruteur',
    'auth.candidate': 'Candidat',
    'auth.googleLogin': 'Continuer avec Google',
    'auth.alreadyHaveAccount': 'Vous avez déjà un compte?',
    'auth.dontHaveAccount': 'Vous n\'avez pas de compte?',
    'auth.loginPrompt': 'Se connecter',
    'auth.signUpPrompt': 'S\'inscrire',
    // Auth Errors
    'auth.error.emailRequired': 'L\'email est requis',
    'auth.error.emailInvalid': 'Veuillez entrer une adresse email valide',
    'auth.error.passwordRequired': 'Le mot de passe est requis',
    'auth.error.passwordMin': 'Le mot de passe doit contenir au moins 6 caractères',
    'auth.error.emailNotRegistered': 'Cet email n\'est pas enregistré. Veuillez vous inscrire.',
    'auth.error.emailAlreadyRegistered': 'Cet email est déjà enregistré. Veuillez vous connecter.',
    'auth.error.incorrectPassword': 'Mot de passe incorrect. Veuillez réessayer.',
    'auth.error.databaseError': 'Erreur de connexion à la base de données. Veuillez réessayer plus tard.',
    // Plans
    'plans.title': 'Choisissez votre plan',
    'plans.subtitle': 'Sélectionnez le plan qui correspond le mieux à vos besoins',
    'plans.currentPlan': 'Plan actuel',
    'plans.free.name': 'Plan Gratuit',
    'plans.free.price': 'Gratuit',
    'plans.free.description': 'Idéal pour les nouveaux utilisateurs qui découvrent la plateforme.',
    'plans.free.feature1': 'Créer et télécharger des offres d\'emploi / CV vidéo',
    'plans.free.feature2': 'Navigation et candidatures de base',
    'plans.free.feature3': 'Recommandations standard',
    'plans.free.feature4': 'Visibilité de profil de base',
    'plans.free.feature5': 'Aperçu limité de l\'assistance IA',
    'plans.plus.name': 'Plan JobUmi Plus',
    'plans.plus.price': '9,99 CAD/mois',
    'plans.plus.description': 'Pour les chercheurs d\'emploi actifs qui veulent plus de visibilité et des outils plus intelligents.',
    'plans.plus.feature1': 'Tout dans le plan gratuit',
    'plans.plus.feature2': 'Génération de scripts IA illimitée',
    'plans.plus.feature3': 'Rapport de données de recherche d\'emploi',
    'plans.plus.feature4': 'Boost d\'exposition (3/mois)',
    'plans.premium.name': 'Plan JobUmi Premium',
    'plans.premium.price': 'Nous contacter',
    'plans.premium.description': 'Pour les candidats sérieux en compétition pour des opportunités de haute qualité.',
    'plans.premium.feature1': 'Tout dans JobUmi Plus',
    'plans.premium.feature2': 'Analyse vidéo IA et suggestions',
    'plans.premium.feature3': '3 entretiens simulés par mois',
    'plans.premium.feature4': 'Accès à tous les cours vidéo',
    'plans.plan': 'Plan',
    'plans.upgrade': 'Améliorer',
    'plans.subscribe': 'S\'abonner',
    'plans.alreadySubscribed': 'Déjà abonné',
    'plans.alreadySubscribedMessage': 'Vous êtes déjà sur ce plan.',
    'plans.confirmUpgrade': 'Confirmer l\'amélioration',
    'plans.confirmDowngrade': 'Confirmer la rétrogradation',
    'plans.confirmSubscribe': 'Confirmer l\'abonnement',
    'plans.upgradeMessage': 'Vous serez facturé',
    'plans.downgradeMessage': 'Votre plan sera rétrogradé immédiatement. Aucun remboursement ne sera effectué.',
    'plans.subscribeMessage': 'Vous serez facturé',
    'plans.forUpgrade': 'pour cette amélioration',
    'plans.upgradeSuccess': 'Amélioration réussie',
    'plans.upgradedTo': 'Vous avez été amélioré à',
    'plans.upgradeCost': 'Coût de l\'amélioration',
    'plans.downgradeSuccess': 'Rétrogradation réussie',
    'plans.downgradedTo': 'Vous avez été rétrogradé à',
    'plans.subscribeSuccess': 'Abonnement réussi',
    'plans.subscribedTo': 'Vous êtes maintenant abonné à',
    'plans.cancelTitle': 'Annuler l\'abonnement',
    'plans.cancelMessage': 'Êtes-vous sûr de vouloir annuler ? Vous aurez toujours accès jusqu\'à l\'expiration de votre abonnement.',
    'plans.confirmCancel': 'Oui, annuler',
    'plans.cancelSuccess': 'Abonnement annulé',
    'plans.cancelSuccessMessage': 'Votre abonnement a été annulé. Vous pouvez toujours l\'utiliser jusqu\'à la date d\'expiration.',
    'plans.cancelSubscription': 'Annuler l\'abonnement',
    'plans.resumeSubscription': 'Reprendre l\'abonnement',
    'plans.resumeTitle': 'Reprendre l\'abonnement',
    'plans.resumeMessage': 'Voulez-vous reprendre votre abonnement? Votre plan sera renouvelé automatiquement à la date d\'expiration.',
    'plans.confirmResume': 'Oui, reprendre',
    'plans.resumeSuccess': 'Abonnement repris',
    'plans.resumeSuccessMessage': 'Votre abonnement a été repris et sera renouvelé automatiquement.',
    'plans.renewsOn': 'Renouvellement le',
    'plans.expiresOn': 'Expire le',
    'plans.noSubscription': 'Aucun abonnement actif',
    'plans.bonusCredits': 'Crédits bonus',
    // Credits
    'credits.balance': 'Crédits',
    'credits.credits': 'crédits',
    'credits.useForAI': 'Utiliser pour les fonctionnalités IA',
    'credits.insufficientTitle': 'Crédits insuffisants',
    'credits.insufficientMessage': 'Vous avez besoin de',
    'credits.toUseFeature': 'pour utiliser cette fonctionnalité',
    'credits.currentBalance': 'Solde actuel',
    'credits.buyCredits': 'Acheter des crédits',
    'credits.demoTitle': 'Mode démo',
    'credits.demoMessage': 'L\'achat de crédits sera bientôt disponible. Contactez le support pour plus de crédits.',
    'credits.consumeError': 'Échec de la consommation des crédits. Veuillez réessayer.',
    // Subscription Feature Gates
    'subscription.featureLockedTitle': 'Fonctionnalité verrouillée',
    'subscription.featureLockedMessage': 'Améliorez votre plan pour accéder à cette fonctionnalité.',
    'subscription.upgradePlan': 'Améliorer le plan',
    // Company Profile
    'companyProfile.title': 'Profil de l\'entreprise',
    'companyProfile.subtitle': 'Gérez les informations de votre entreprise',
    'companyProfile.logo': 'Logo de l\'entreprise',
    'companyProfile.name': 'Nom de l\'entreprise',
    'companyProfile.website': 'Site web de l\'entreprise',
    'companyProfile.description': 'Description de l\'entreprise',
    'companyProfile.vision': 'Vision de l\'entreprise',
    'companyProfile.address': 'Adresse de l\'entreprise',
    'companyProfile.contact': 'Contact de l\'entreprise',
    'companyProfile.video': 'Vidéo de l\'entreprise',
    'companyProfile.uploadLogo': 'Télécharger le logo',
    'companyProfile.uploadVideo': 'Télécharger la vidéo',
    'companyProfile.saveSuccess': 'Profil de l\'entreprise enregistré avec succès!',
    'companyProfile.videoReady': 'Vidéo prête à télécharger',
    'companyProfile.videoUploadFailed': 'Échec du téléchargement de la vidéo. Veuillez réessayer.',
    // Candidate Profile
    'candidateProfile.title': 'Profil du candidat',
    'candidateProfile.subtitle': 'Gérez votre profil professionnel',
    'candidateProfile.photo': 'Photo du candidat',
    'candidateProfile.name': 'Nom du candidat',
    'candidateProfile.title_field': 'Titre du candidat',
    'candidateProfile.bio': 'Biographie',
    'candidateProfile.skills': 'Compétences',
    'candidateProfile.education': 'Formation',
    'candidateProfile.experience': 'Expérience',
    'candidateProfile.languages': 'Langues',
    'candidateProfile.video': 'Vidéo du candidat',
    'candidateProfile.uploadPhoto': 'Télécharger la photo',
    'candidateProfile.uploadVideo': 'Télécharger la vidéo',
    'candidateProfile.saveSuccess': 'Profil du candidat enregistré avec succès!',
    // Home/Feed
    'home.searchPlaceholder': 'Rechercher des emplois...',
    'home.filterButton': 'Filtrer',
    'home.loginPrompt': 'Veuillez vous connecter pour voir les emplois',
    'home.loginSubtitle': 'Connectez-vous pour parcourir les opportunités d\'emploi',
    'home.loginButton': 'Se connecter',
    'home.signUpButton': 'S\'inscrire',
    // Filters
    'filter.title': 'Filtres d\'emploi',
    'filter.videoType': 'Type de vidéo',
    'filter.allVideos': 'Toutes les vidéos',
    'filter.jobOffers': 'Offres d\'emploi uniquement',
    'filter.candidateVideos': 'Vidéos de candidats uniquement',
    'filter.jobType': 'Type d\'emploi',
    'filter.contractType': 'Type de contrat',
    'filter.workLocation': 'Type de lieu de travail',
    'filter.salary': 'Salaire',
    'filter.salaryPeriod': 'Période de salaire',
    'filter.languages': 'Langues',
    'filter.otherPreferences': 'Autres préférences',
    'filter.dailyNotification': 'Notification quotidienne',
    'filter.dailyNotificationDesc': 'Recevoir une notification quotidienne basée sur vos critères de recherche',
    'filter.reset': 'Réinitialiser',
    'filter.apply': 'Appliquer les filtres',
    'filter.saveFilters': 'Enregistrer les filtres',
    'filter.allWorkTypes': 'Tous les types',
    'filter.allLocations': 'Tous les emplacements',
    'filter.fullTime': 'Temps plein',
    'filter.partTime': 'Temps partiel',
    'filter.consultant': 'Consultant',
    'filter.intern': 'Stagiaire',
    'filter.permanent': 'Permanent',
    'filter.temporary': 'Temporaire',
    'filter.freelance': 'Freelance',
    'filter.onSite': 'Sur site',
    'filter.remote': 'Télétravail',
    'filter.hybrid': 'Hybride',
    'filter.perHour': 'Par heure',
    'filter.perDay': 'Par jour',
    'filter.perMonth': 'Par mois',
    'filter.perYear': 'Par an',
    // My Jobs/Offers
    'myJobs.title': 'Mes emplois',
    'myJobs.loginPrompt': 'Veuillez vous connecter pour voir vos emplois',
    'myJobs.noJobs': 'Aucun emploi trouvé',
    'myJobs.openToApply': 'Ouvert aux candidatures',
    'myJobs.edit': 'Modifier',
    'myJobs.delete': 'Supprimer',
    'myJobs.myApplications': 'Mes candidatures',
    'myJobs.myResumes': 'Mes CV',
    // Messages
    'messages.title': 'Messages',
    'messages.loginPrompt': 'Veuillez vous connecter pour voir les messages',
    'messages.noMessages': 'Aucun message',
    'messages.loginRequired': 'Veuillez vous connecter pour voir les messages',
    'messages.loginSubtitle': 'Connectez-vous pour accéder à vos conversations',
    'messages.noMessagesSubtitle': 'Commencez à communiquer avec des recruteurs ou des candidats',
    'messages.userNotAvailable': 'Utilisateur non disponible',
    'messages.chatNotConnected': 'Chat non connecté. Veuillez réessayer.',
    'messages.failedToCreateChat': 'Échec de la création du chat. Veuillez réessayer.',
    'myJobs.loginRequired': 'Veuillez vous connecter pour voir vos emplois',
    'myJobs.loginSubtitle': 'Connectez-vous pour accéder à vos emplois enregistrés et postulés',
    // Contacts
    'contacts.userNotAvailable': 'Utilisateur non disponible',
    'contacts.addedSuccessfully': 'Contact ajouté avec succès',
    'contacts.alreadyExists': 'Ce contact existe déjà',
    'contacts.failedToAdd': 'Échec de l\'ajout du contact',
    // Common (info)
    'common.info': 'Info',
    // Chat
    'chat.deleteChat': 'Supprimer la conversation',
    'chat.deleteChatConfirm': 'Êtes-vous sûr de vouloir supprimer cette conversation ? Cette action est irréversible.',
    'chat.deleteError': 'Échec de la suppression de la conversation',
    'chat.pin': 'Épingler',
    'chat.unpin': 'Désépingler',
    // Post
    'post.title': 'Publier',
    'post.loginPrompt': 'Veuillez vous connecter pour publier',
    'post.loginRequired': 'Veuillez vous connecter pour publier',
    'post.loginSubtitle': 'Connectez-vous pour créer votre profil ou publier des offres d\'emploi',
    'post.record': 'Enregistrer une vidéo',
    'post.upload': 'Télécharger une vidéo',
    'post.continue': 'Continuer',
    'post.skip': 'Passer',
    'post.publish': 'Publier',
    'post.saveAsDraft': 'Enregistrer comme brouillon',
    'post.whatToCreate': 'Que souhaitez-vous créer ?',
    'post.selectOption': 'Sélectionnez une option pour commencer',
    'post.postJobOffer': 'Publier une offre d\'emploi',
    'post.postJobOfferDesc': 'Créez une offre d\'emploi vidéo pour attirer les meilleurs candidats',
    'post.postVideoContent': 'Publier du contenu vidéo',
    'post.postVideoContentRecruiter': 'Mon Entreprise',
    'post.postVideoContentCandidate': 'Mes Compétences',
    'post.postVideoContentRecruiterDesc': 'Partagez la culture d\'entreprise, des conseils ou des insights',
    'post.postVideoContentCandidateDesc': 'Présentez vos compétences, projets ou parcours professionnel',
    'post.addCV': 'Ajouter un CV',
    'post.addCVDesc': 'Téléchargez votre CV et laissez l\'IA créer votre profil professionnel',
    'post.uploadVideo': 'Télécharger la vidéo',
    'post.reuploadVideo': 'Retélécharger la vidéo',
    'post.recordAgain': 'Réenregistrer',
    'post.recordVideoOffer': 'Enregistrer une vidéo d\'offre',
    'post.recordVideoOfferDesc': 'Créez une courte vidéo pour présenter votre offre d\'emploi (max 60 secondes)',
    'post.pickAFrame': 'Choisir une image',
    'post.captureThisFrame': 'Définir comme couverture',
    'post.firstFrame': 'Première image',
    'post.uploadCover': 'Télécharger la couverture',
    'post.noCoverSelected': 'Aucune couverture sélectionnée',
    // Applicants
    'applicants.title': 'Candidats',
    'applicants.count': '{count} candidats',
    'applicants.noApplicants': 'Aucun candidat pour le moment',
    'applicants.name': 'Nom',
    'applicants.appliedDate': 'Candidature',
    'applicants.matchScore': 'Score de correspondance IA',
    'applicants.resumeDetail': 'Détail du CV',
    'applicants.resumeVideo': 'Vidéo CV',
    'applicants.resumeText': 'Texte du CV',
    'applicants.viewCount': 'Nombre de vues',
    'applicants.viewDuration': 'Durée de visionnage',
    'applicants.viewProfile': 'Voir le profil',
    'applicants.reject': 'Rejeter',
    'applicants.approve': 'Approuver',
    'applicants.message': 'Message',
    'applicants.addFriend': 'Ajouter comme ami',
    // CV & Resume
    'cv.uploadTitle': 'Télécharger votre CV',
    'cv.uploadSubtitle': 'Téléchargez votre CV et laissez l\'IA l\'analyser pour créer votre profil professionnel',
    'cv.tapToUpload': 'Appuyez pour télécharger votre CV',
    'cv.supportedFormats': 'Format pris en charge : PDF',
    'cv.changeFile': 'Changer de fichier',
    'cv.analyzingCV': 'Analyse de votre CV...',
    'cv.analyzeCV': 'Analyser le CV',
    'cv.skipUpload': 'Passer',
    'cv.tips': 'Conseils',
    'cv.tip1': 'Assurez-vous que votre CV est à jour',
    'cv.tip2': 'Incluez vos coordonnées',
    'cv.tip3': 'Mettez en évidence vos compétences et expériences clés',
    'cv.noFileSelected': 'Aucun fichier sélectionné',
    'cv.pleaseUploadCV': 'Veuillez télécharger votre CV pour continuer',
    'cv.analysisComplete': 'Analyse du CV terminée ! Vérifiez et modifiez votre profil.',
    // My Jobs
    'myJobs.applications': 'Candidatures',
    'myJobs.resumes': 'CV',
    'myJobs.mySkills': 'Compétences',
    'myJobs.offers': 'Offres',
    'myJobs.company': 'Entreprise',
    'myJobs.candidates': 'Candidats',
    'myJobs.noApplications': 'Aucune candidature pour le moment',
    'myJobs.noResumes': 'Aucun CV pour le moment',
    'myJobs.noSkillsVideos': 'Aucune vidéo de compétences pour le moment',
    'myJobs.noCompanyVideos': 'Aucune vidéo d\'entreprise pour le moment',
    'myJobs.noCandidates': 'Aucun candidat pour le moment',
    'myJobs.createResume': 'Créer un CV',
    'myJobs.createSkillsVideo': 'Créer une vidéo de compétences',
    'myJobs.createCompanyVideo': 'Créer une vidéo d\'entreprise',
    'myJobs.searchCandidates': 'Rechercher par nom, formation, compétences...',
    'myJobs.appliedPosition': 'Poste postulé',
    'myJobs.aiMatchScore': 'Correspondance IA',
    // Company detail
    'company.visitCompany': 'Visiter l\'entreprise',
    'company.recruiterProfile': 'Profil du recruteur',
    'company.jobOffers': 'Offres d\'emploi',
    'company.companyVideos': 'Vidéos d\'entreprise',
    'company.noVideosYet': 'Aucune vidéo pour le moment',
    'company.deleteConfirmTitle': 'Supprimer la vidéo d\'entreprise ?',
    'company.deleteConfirmMessage': 'Cette action supprimera définitivement cette vidéo d\'entreprise et toutes les données associées. Cette action est irréversible.',
    'company.deleted': 'Vidéo d\'entreprise supprimée',
    'company.deleteError': 'Échec de la suppression. Veuillez réessayer.',
    // Apply
    'apply.title': 'Postuler à l\'emploi',
    'apply.selectResume': 'Sélectionnez un CV pour postuler',
    'apply.noResumesAvailable': 'Aucun CV disponible',
    'apply.createResumeFirst': 'Veuillez d\'abord créer un CV',
    'apply.submit': 'Soumettre la candidature',
    'apply.applicationSubmitted': 'Candidature soumise avec succès !',
    'apply.screeningQuestions': 'Questions de sélection',
    'apply.screeningQuestionsHint': 'Veuillez répondre aux questions suivantes du recruteur',
    'apply.yourAnswer': 'Votre réponse...',
    'apply.pleaseAnswerAllQuestions': 'Veuillez répondre à toutes les questions de sélection',
    // CV Steps
    'cvSteps.experience': 'Expérience professionnelle',
    'cvSteps.education': 'Formation',
    'cvSteps.languages': 'Langues',
    'cvSteps.bio': 'Bio',
    'cvSteps.video': 'Vidéo',
    'cvSteps.questions': 'Questions',
    'cvSteps.verification': 'Vérification',
    'cvSteps.finish': 'Terminer',
    'cvSteps.addExperience': 'Ajouter une expérience',
    'cvSteps.addEducation': 'Ajouter une formation',
    'cvSteps.addLanguage': 'Ajouter une langue',
    'cvSteps.jobTitle': 'Titre du poste',
    'cvSteps.company': 'Entreprise',
    'cvSteps.location': 'Lieu',
    'cvSteps.startDate': 'Date de début',
    'cvSteps.endDate': 'Date de fin',
    'cvSteps.current': 'Je travaille actuellement ici',
    'cvSteps.description': 'Description',
    'cvSteps.school': 'École',
    'cvSteps.degree': 'Diplôme',
    'cvSteps.field': 'Domaine d\'études',
    'cvSteps.language': 'Langue',
    'cvSteps.proficiency': 'Niveau',
    'cvSteps.generateBio': 'Générer une bio IA',
    'cvSteps.generatingBio': 'Génération de la bio...',
    'cvSteps.bioGenerated': 'Bio générée avec succès !',
    'cvSteps.recordVideo': 'Enregistrer une vidéo',
    'cvSteps.uploadVideo': 'Télécharger une vidéo',
    'cvSteps.optional': 'Optionnel',
    'cvSteps.question': 'Question',
    'cvSteps.answer': 'Réponse',
    'cvSteps.reviewInfo': 'Vérifiez vos informations',
    'cvSteps.publish': 'Publier le CV',
    'cvSteps.saveAsDraft': 'Enregistrer comme brouillon',
    'cvSteps.congratulations': 'Félicitations !',
    'cvSteps.resumeCreated': 'Votre CV a été créé avec succès',
    'cvSteps.viewResume': 'Voir le CV',
    'cvSteps.createAnother': 'Créer un autre',
    'cvSteps.continue': 'Continuer',
    'cvSteps.back': 'Retour',
    'cvSteps.skip': 'Passer',
    // Company Profile (additional)
    'companyProfile.namePlaceholder': 'ex. Tech Corp Inc.',
    'companyProfile.websitePlaceholder': 'ex. https://techcorp.com',
    'companyProfile.descriptionPlaceholder': 'Parlez de votre entreprise aux candidats...',
    'companyProfile.visionPlaceholder': 'Partagez la vision et la mission de votre entreprise...',
    'companyProfile.addressPlaceholder': 'ex. 123 Rue Principale, Montréal, QC',
    'companyProfile.contactPlaceholder': 'ex. contact@techcorp.com ou +1 234 567 8900',
    'companyProfile.videoSelected': 'Vidéo sélectionnée',
    'companyProfile.permissionNeeded': 'Permission requise',
    'companyProfile.permissionRequired': 'Permission requise',
    'companyProfile.photoPermission': 'La permission de la bibliothèque photo est requise',
    'companyProfile.logoPermission': 'La permission de la bibliothèque photo est requise pour télécharger le logo',
    'companyProfile.videoPermission': 'La permission de la bibliothèque vidéo est requise',
    'companyProfile.saveFailed': 'Échec de la sauvegarde du profil entreprise',
    'companyProfile.nameRequired': 'Le nom de l\'entreprise est requis',
    'companyProfile.logoUploadFailed': 'Échec du téléchargement du logo. Veuillez réessayer.',
    'companyProfile.incompleteTitle': 'Compléter le profil de l\'entreprise',
    'companyProfile.incompleteMessage': 'Votre offre d\'emploi a été publiée ! Pour la rendre plus attractive aux candidats, veuillez compléter votre profil d\'entreprise.',
    'companyProfile.setupNow': 'Configurer maintenant',
    'companyProfile.later': 'Plus tard',
    'companyProfile.requiredTitle': 'Profil d\'entreprise requis',
    'companyProfile.requiredMessage': 'Veuillez compléter votre profil d\'entreprise avant de publier des offres d\'emploi ou des vidéos d\'entreprise.',
    'companyProfile.fillNow': 'Remplir maintenant',
    // Candidate Profile (additional)
    'candidateProfile.namePlaceholder': 'ex. Jean Dupont',
    'candidateProfile.titlePlaceholder': 'ex. Ingénieur logiciel',
    'candidateProfile.bioPlaceholder': 'Parlez de vous aux recruteurs...',
    'candidateProfile.skillsPlaceholder': 'ex. JavaScript, React, Node.js',
    'candidateProfile.educationPlaceholder': 'ex. Licence en informatique',
    'candidateProfile.experiencePlaceholder': 'ex. 5 ans en développement logiciel',
    'candidateProfile.languagesPlaceholder': 'ex. Anglais, Français, Espagnol',
    'candidateProfile.videoSelected': 'Vidéo sélectionnée',
    'candidateProfile.permissionNeeded': 'Permission requise',
    'candidateProfile.permissionRequired': 'Permission requise',
    'candidateProfile.photoPermission': 'La permission de la bibliothèque photo est requise',
    'candidateProfile.videoPermission': 'La permission de la bibliothèque vidéo est requise',
    'candidateProfile.saveFailed': 'Échec de la sauvegarde du profil candidat',
    'candidateProfile.nameRequired': 'Le nom est requis',
    'candidateProfile.videoReady': 'Vidéo prête à télécharger',
    'candidateProfile.videoUploadFailed': 'Échec du téléchargement de la vidéo. Veuillez réessayer.',
    'candidateProfile.compressing': 'Compression',
    'candidateProfile.compressingHint': 'Optimisation de la qualité et de la taille de la vidéo...',
    'candidateProfile.uploadingHint': 'Téléchargement vers le stockage cloud...',
    'candidateProfile.recordVideo': 'Enregistrer une vidéo',
    'candidateProfile.selectVideoOption': 'Ajouter une vidéo',
    // Company Profile
    'companyProfile.recordVideo': 'Enregistrer une vidéo',
    'companyProfile.selectVideoOption': 'Ajouter une vidéo',
    // My Account
    'myAccount.fullName': 'Nom complet',
    'myAccount.accountType': 'Type de compte',
    'myAccount.email': 'Adresse e-mail',
    'myAccount.phone': 'Numéro de téléphone',
    'myAccount.address': 'Adresse',
    'myAccount.notSet': 'Non défini',
    'myAccount.edit': 'Modifier',
    'myAccount.enterValue': 'Entrer une valeur',
    'myAccount.permissionNeeded': 'Permission requise',
    'myAccount.photoPermission': 'La permission de la bibliothèque photo est requise',
    'myAccount.photoUpdated': 'Photo de profil mise à jour',
    'myAccount.photoFailed': 'Échec de la mise à jour de la photo de profil',
    'myAccount.updateFailed': 'Échec de la mise à jour du profil',
    'myAccount.changePassword': 'Changer le mot de passe',
    // Change Password
    'changePassword.title': 'Changer le mot de passe',
    'changePassword.currentPassword': 'Entrez le mot de passe actuel',
    'changePassword.newPassword': 'Entrez le nouveau mot de passe',
    'changePassword.confirmPassword': 'Confirmez le nouveau mot de passe',
    'changePassword.success': 'Mot de passe modifié avec succès',
    'changePassword.errorEmpty': 'Tous les champs sont obligatoires',
    'changePassword.errorMismatch': 'Les nouveaux mots de passe ne correspondent pas',
    'changePassword.errorComplexity': 'Le mot de passe doit contenir au moins 8 caractères et au moins 2 des éléments suivants : lettres, chiffres, caractères spéciaux',
    'changePassword.errorCurrentPassword': 'Le mot de passe actuel est incorrect',
    'changePassword.errorNetwork': 'Erreur réseau. Veuillez réessayer plus tard',
    'changePassword.saving': 'Enregistrement...',
    // Settings
    'settings.title': 'Paramètres',
    'settings.notifications': 'Notifications',
    'settings.allowCommunications': 'Autoriser les communications par',
    'settings.email': 'E-mail',
    'settings.notifyProfileViews': 'Me notifier quand un recruteur a vu mon profil',
    'settings.notifyNewJobs': 'Autoriser les notifications pour les nouvelles offres',
    'settings.savedApplied': 'Offres sauvegardées et postulées',
    'settings.autoPlayVideos': 'Lecture automatique des vidéos',
    'settings.neverAutoPlay': 'Ne jamais démarrer les vidéos automatiquement',
    'settings.wifiOnly': 'Connexion Wi-Fi uniquement',
    'settings.mobileAndWifi': 'Avec données mobiles et connexions Wi-Fi',
    'settings.visualEffects': 'Effets visuels',
    'settings.blurEffect': 'Effet de flou',
    'settings.blurEffectDescription': 'Afficher l\'effet de flou sur la superposition vidéo plein écran',
    // Dropdown
    'dropdown.allWorkTypes': 'Tous les types',
    'dropdown.allLocations': 'Tous les lieux',
    'dropdown.searchCity': 'Rechercher une ville...',
    // Common (additional)
    'common.saveChanges': 'Enregistrer les modifications',
    'common.ok': 'OK',
    'common.notice': 'Avis',
    // Job Details Page
    'job.location': 'Lieu',
    'job.jobType': 'Type d\'emploi',
    'job.remoteType': 'Type de télétravail',
    'job.salary': 'Salaire',
    'job.description': 'Description du poste',
    'job.requiredSkills': 'Compétences requises',
    'job.experienceRequired': 'Expérience requise',
    'job.aboutCompany': 'À propos de l\'entreprise',
    'job.applyNow': 'Postuler maintenant',
    'job.edit': 'Modifier',
    'job.editJobOffer': 'Modifier l\'offre d\'emploi',
    'job.workLocationType': 'Lieu de travail',
    'job.title': 'Titre du poste',
    'job.details': 'Détails de l\'offre',
    'job.onlyCandidatesCanApply': 'Seuls les candidats peuvent postuler',
    // My Skill
    'skill.chatMe': 'Me contacter',
    'skill.skillType': 'Type de compétence',
    'skill.skillDescription': 'Description de la compétence',
    'skill.workPreference': 'Préférence de travail',
    'skill.workExperience': 'Expérience professionnelle',
    'skill.viewProfile': 'Voir le profil',
    'skill.mySkill': 'Ma compétence',
    'skill.skillEditor': 'Éditeur de compétence',
    'skill.recordVideo': 'Enregistrer la vidéo',
    'skill.uploadVideo': 'Télécharger la vidéo',
    'skill.skillTitle': 'Titre de la compétence',
    'skill.skillCategory': 'Catégorie de compétence',
    'skill.skillLevel': 'Niveau de compétence',
    'skill.tags': 'Mots-clés',
    'skill.location': 'Lieu',
    'skill.saveChanges': 'Enregistrer',
    'skill.deleteConfirm': 'Confirmer la suppression',
    'skill.deleteConfirmMessage': 'Êtes-vous sûr de vouloir supprimer cette vidéo de compétence ? Cette action est irréversible.',
    'skill.editSkill': 'Modifier la compétence',
    'skill.newVideoSelected': 'Nouvelle vidéo sélectionnée',
    // Filter - Favorites/Bookmarks
    'filter.favoritesOnly': 'Favoris uniquement',
    'filter.bookmarksOnly': 'Signets uniquement',
    // Salary Period Display
    'salary.perHour': 'Heure',
    'salary.perWeek': 'Semaine',
    'salary.perMonth': 'Mois',
    'salary.perYear': 'An',
    // Countries
    'country.canada': 'Canada',
    'country.usa': 'États-Unis',
    // Cities - Canada
    'city.toronto': 'Toronto',
    'city.montreal': 'Montréal',
    'city.vancouver': 'Vancouver',
    'city.calgary': 'Calgary',
    'city.ottawa': 'Ottawa',
    'city.edmonton': 'Edmonton',
    'city.winnipeg': 'Winnipeg',
    'city.quebecCity': 'Ville de Québec',
    'city.halifax': 'Halifax',
    'city.victoria': 'Victoria',
    // Cities - USA
    'city.newYork': 'New York',
    'city.sanFrancisco': 'San Francisco',
    'city.losAngeles': 'Los Angeles',
    'city.chicago': 'Chicago',
    'city.boston': 'Boston',
    'city.seattle': 'Seattle',
    'city.austin': 'Austin',
    'city.denver': 'Denver',
    'city.miami': 'Miami',
    'city.atlanta': 'Atlanta',
    // Job Detail Tabs
    'jobDetail.jobOffer': 'Offre d\'emploi',
    'jobDetail.comments': 'Commentaires',
    // Search Placeholder
    'search.placeholder': 'Titre du poste, mots-clés ou entreprise',
    // Auth Buttons
    'auth.loginButton': 'Connexion',
    'auth.signUpButton': 'S\'inscrire',
    // Badge Labels
    'badge.candidate': 'Candidat(e)',
    'badge.skills': 'Compétences',
    // Work Location Types
    'workLocation.remote': 'À distance',
    'workLocation.hybrid': 'Hybride',
    'workLocation.onsite': 'Sur site',
    // Login Page
    'login.title': 'Connexion',
    'login.emailPlaceholder': 'E-mail',
    'login.passwordPlaceholder': 'Mot de passe',
    'login.forgotPassword': 'Mot de passe oublié ?',
    'login.loginWithEmail': 'Se connecter par e-mail',
    'login.loggingIn': 'Connexion en cours...',
    'login.continueWithGoogle': 'Continuer avec Google',
    'login.signingIn': 'Connexion en cours...',
    'login.dontHaveAccount': 'Vous n\'avez pas de compte ?',
    'login.register': 'S\'inscrire',
    'login.welcomeTitle': 'Bienvenue sur JobUmi !',
    'login.welcomeSubtitle': 'Veuillez sélectionner comment vous souhaitez utiliser l\'application :',
    'login.findJob': 'Trouver un emploi',
    'login.findJobDesc': 'Je cherche des opportunités d\'emploi',
    'login.hireTalent': 'Recruter des talents',
    'login.hireTalentDesc': 'Je recrute pour mon entreprise',
    'login.cancel': 'Annuler',
    // Register Page
    'register.title': 'Inscription',
    'register.emailPlaceholder': 'E-mail',
    'register.passwordPlaceholder': 'Mot de passe (A-Z, a-z, 0-9)',
    'register.selectRole': 'Sélectionnez votre rôle',
    'register.recruiter': 'Recruteur',
    'register.candidate': 'Candidat',
    'register.createAccount': 'Créer un compte',
    'register.creatingAccount': 'Création du compte...',
    'register.signUpWithGoogle': 'S\'inscrire avec Google',
    'register.signingUp': 'Inscription en cours...',
    'register.alreadyHaveAccount': 'Vous avez déjà un compte ?',
    'register.login': 'Se connecter',
    // Password Complexity Error
    'auth.error.passwordMinLength': 'Le mot de passe doit contenir au moins 6 caractères',
    'auth.error.passwordComplexity': 'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre',
  },
  es: {
    // Tabs
    'tab.home': 'Inicio',
    'tab.myJobs': 'Mis empleos',
    'tab.myOffers': 'Mis ofertas',
    'tab.messages': 'Mensajes',
    'tab.profile': 'Perfil',
    'tab.courses': 'Cursos',
    'tab.profiles': 'Perfiles',
    'tab.post': 'Publicar',
    // Courses
    'courses.chapters': 'capítulos',
    'courses.lessons': 'lecciones',
    'courses.empty': 'No hay cursos disponibles',
    'courses.publish': 'Publicar',
    'courses.searchPlaceholder': 'Buscar cursos...',
    'courses.loginToWatch': 'Inicia sesión para ver cursos',
    'courses.filter.all': 'Todos',
    'courses.filter.free': 'Gratis',
    'courses.filter.paid': 'De pago',
    'courses.category.all': 'Todos',
    'courses.category.interview': 'Entrevista',
    'courses.category.skills': 'Habilidades',
    'courses.category.career': 'Carrera',
    'courses.view.all': 'Todos los cursos',
    'courses.view.favorites': 'Favoritos',
    'courses.view.purchased': 'Comprados',
    // Profile Menu
    'profile.dashboard': 'Panel',
    'profile.myAccount': 'Mi cuenta',
    'profile.settings': 'Configuración',
    'profile.themeMode': 'Modo de tema',
    'profile.plans': 'Planes',
    'profile.termsOfUse': 'Términos de uso',
    'profile.confidentiality': 'Confidencialidad',
    'profile.language': 'Idioma',
    'profile.logout': 'Cerrar sesión',
    'profile.companyProfile': 'Perfil de la empresa',
    'profile.candidateProfile': 'Perfil del candidato',
    'profile.loginRequired': 'Inicia sesión para ver tu perfil',
    'profile.loginSubtitle': 'Inicia sesión para acceder a la configuración de tu cuenta',
    // Profiles
    'profiles.mySkills': 'Mis habilidades',
    'profiles.myCompanies': 'Mis empresas',
    'profiles.noSkills': 'Sin videos de habilidades',
    'profiles.noCompanies': 'Sin videos de empresas',
    'profiles.noVideos': 'Sin videos disponibles',
    'profiles.loginToView': 'Inicia sesión para ver tus videos',
    'profiles.loginRequired': 'Por favor inicia sesión para ver',
    'profiles.searchPlaceholder': 'Buscar tus videos...',
    // Theme
    'theme.option.auto': 'Seguir sistema (Auto)',
    'theme.option.light': 'Claro (Light)',
    'theme.option.dark': 'Oscuro',
    // Common
    'common.back': 'Atrás',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.continue': 'Continuar',
    'common.skip': 'Omitir',
    'common.edit': 'Editar',
    'common.delete': 'Eliminar',
    'common.apply': 'Aplicar',
    'common.search': 'Buscar',
    'common.filter': 'Filtrar',
    'common.loading': 'Cargando...',
    'common.uploading': 'Subiendo',
    'common.success': 'Éxito',
    'common.error': 'Error',
    'common.confirm': 'Confirmar',
    'common.login': 'Iniciar sesión',
    'common.signUp': 'Registrarse',
    'common.loginRequired': 'Inicio de sesión requerido',
    'common.loginToUseFeature': 'Por favor inicia sesión para usar esta función',
    'common.loginToSave': 'Por favor inicia sesión para guardar empleos',
    'common.loginToComment': 'Por favor inicia sesión para comentar',
    'common.loginToShare': 'Por favor inicia sesión para compartir',
    'common.loginToApply': 'Por favor inicia sesión para postularte',
    'common.loginToChat': 'Por favor inicia sesión para chatear',
    // Auth
    'auth.login': 'Iniciar sesión',
    'auth.register': 'Registrarse',
    'auth.signUp': 'Registrarse',
    'auth.email': 'Correo electrónico',
    'auth.password': 'Contraseña',
    'auth.passwordMin': 'Contraseña (mín 6 caracteres)',
    'auth.selectRole': 'Selecciona tu rol',
    'auth.recruiter': 'Reclutador',
    'auth.candidate': 'Candidato',
    'auth.googleLogin': 'Continuar con Google',
    'auth.alreadyHaveAccount': '¿Ya tienes una cuenta?',
    'auth.dontHaveAccount': '¿No tienes una cuenta?',
    'auth.loginPrompt': 'Iniciar sesión',
    'auth.signUpPrompt': 'Registrarse',
    // Auth Errors
    'auth.error.emailRequired': 'El correo electrónico es obligatorio',
    'auth.error.emailInvalid': 'Por favor ingresa un correo electrónico válido',
    'auth.error.passwordRequired': 'La contraseña es obligatoria',
    'auth.error.passwordMin': 'La contraseña debe tener al menos 6 caracteres',
    'auth.error.emailNotRegistered': 'Este correo no está registrado. Por favor regístrate.',
    'auth.error.emailAlreadyRegistered': 'Este correo ya está registrado. Por favor inicia sesión.',
    'auth.error.incorrectPassword': 'Contraseña incorrecta. Por favor intenta de nuevo.',
    'auth.error.databaseError': 'Error de conexión a la base de datos. Por favor intenta más tarde.',
    // Plans
    'plans.title': 'Elige tu plan',
    'plans.subtitle': 'Selecciona el plan que mejor se adapte a tus necesidades',
    'plans.currentPlan': 'Plan actual',
    'plans.free.name': 'Plan Gratuito',
    'plans.free.price': 'Gratis',
    'plans.free.description': 'Ideal para nuevos usuarios que exploran la plataforma.',
    'plans.free.feature1': 'Crear y subir ofertas de trabajo / currículums en video',
    'plans.free.feature2': 'Navegación y aplicaciones básicas',
    'plans.free.feature3': 'Recomendaciones estándar',
    'plans.free.feature4': 'Visibilidad de perfil básica',
    'plans.free.feature5': 'Vista previa limitada de asistencia IA',
    'plans.plus.name': 'Plan JobUmi Plus',
    'plans.plus.price': 'CAD 9.99/mes',
    'plans.plus.description': 'Para buscadores de empleo activos que quieren mayor visibilidad y herramientas más inteligentes.',
    'plans.plus.feature1': 'Todo en el plan gratuito',
    'plans.plus.feature2': 'Generación ilimitada de guiones IA',
    'plans.plus.feature3': 'Informe de datos de búsqueda de empleo',
    'plans.plus.feature4': 'Impulso de exposición (3/mes)',
    'plans.premium.name': 'Plan JobUmi Premium',
    'plans.premium.price': 'CAD 14.99/mes',
    'plans.premium.description': 'Para candidatos serios que compiten por oportunidades de alta calidad.',
    'plans.premium.feature1': 'Todo en JobUmi Plus',
    'plans.premium.feature2': 'Análisis de video IA y sugerencias',
    'plans.premium.feature3': '3 entrevistas simuladas por mes',
    'plans.premium.feature4': 'Acceso a todos los cursos en video',
    'plans.plan': 'Plan',
    'plans.upgrade': 'Mejorar',
    'plans.subscribe': 'Suscribirse',
    'plans.alreadySubscribed': 'Ya suscrito',
    'plans.alreadySubscribedMessage': 'Ya estás en este plan.',
    'plans.confirmUpgrade': 'Confirmar mejora',
    'plans.confirmDowngrade': 'Confirmar degradación',
    'plans.confirmSubscribe': 'Confirmar suscripción',
    'plans.upgradeMessage': 'Se te cobrará',
    'plans.downgradeMessage': 'Tu plan será degradado inmediatamente. No se emitirá reembolso.',
    'plans.subscribeMessage': 'Se te cobrará',
    'plans.forUpgrade': 'por esta mejora',
    'plans.upgradeSuccess': 'Mejora exitosa',
    'plans.upgradedTo': 'Has sido mejorado a',
    'plans.upgradeCost': 'Costo de mejora',
    'plans.downgradeSuccess': 'Degradación exitosa',
    'plans.downgradedTo': 'Has sido degradado a',
    'plans.subscribeSuccess': 'Suscripción exitosa',
    'plans.subscribedTo': 'Ahora estás suscrito a',
    'plans.cancelTitle': 'Cancelar suscripción',
    'plans.cancelMessage': '¿Estás seguro de que quieres cancelar? Aún tendrás acceso hasta que expire tu suscripción.',
    'plans.confirmCancel': 'Sí, cancelar',
    'plans.cancelSuccess': 'Suscripción cancelada',
    'plans.cancelSuccessMessage': 'Tu suscripción ha sido cancelada. Aún puedes usarla hasta la fecha de expiración.',
    'plans.cancelSubscription': 'Cancelar suscripción',
    'plans.resumeSubscription': 'Reanudar suscripción',
    'plans.resumeTitle': 'Reanudar suscripción',
    'plans.resumeMessage': '¿Desea reanudar su suscripción? Su plan se renovará automáticamente en la fecha de vencimiento.',
    'plans.confirmResume': 'Sí, reanudar',
    'plans.resumeSuccess': 'Suscripción reanudada',
    'plans.resumeSuccessMessage': 'Su suscripción ha sido reanudada y se renovará automáticamente.',
    'plans.renewsOn': 'Se renueva el',
    'plans.expiresOn': 'Expira el',
    'plans.noSubscription': 'Sin suscripción activa',
    'plans.bonusCredits': 'Créditos de bonificación',
    // Credits
    'credits.balance': 'Créditos',
    'credits.credits': 'créditos',
    'credits.useForAI': 'Usar para funciones de IA',
    'credits.insufficientTitle': 'Créditos insuficientes',
    'credits.insufficientMessage': 'Necesitas',
    'credits.toUseFeature': 'para usar esta función',
    'credits.currentBalance': 'Saldo actual',
    'credits.buyCredits': 'Comprar créditos',
    'credits.demoTitle': 'Modo demo',
    'credits.demoMessage': 'La compra de créditos estará disponible pronto. Contacta al soporte para más créditos.',
    'credits.consumeError': 'Error al consumir créditos. Por favor, inténtalo de nuevo.',
    // Subscription Feature Gates
    'subscription.featureLockedTitle': 'Función bloqueada',
    'subscription.featureLockedMessage': 'Mejora tu plan para acceder a esta función.',
    'subscription.upgradePlan': 'Mejorar plan',
    // Company Profile
    'companyProfile.title': 'Perfil de la empresa',
    'companyProfile.subtitle': 'Gestiona la información de tu empresa',
    'companyProfile.logo': 'Logo de la empresa',
    'companyProfile.name': 'Nombre de la empresa',
    'companyProfile.website': 'Sitio web de la empresa',
    'companyProfile.description': 'Descripción de la empresa',
    'companyProfile.vision': 'Visión de la empresa',
    'companyProfile.address': 'Dirección de la empresa',
    'companyProfile.contact': 'Contacto de la empresa',
    'companyProfile.video': 'Video de la empresa',
    'companyProfile.uploadLogo': 'Subir logo',
    'companyProfile.uploadVideo': 'Subir video',
    'companyProfile.saveSuccess': '¡Perfil de la empresa guardado con éxito!',
    'companyProfile.videoReady': 'Video listo para subir',
    'companyProfile.videoUploadFailed': 'Error al subir el video. Por favor intenta de nuevo.',
    // Candidate Profile
    'candidateProfile.title': 'Perfil del candidato',
    'candidateProfile.subtitle': 'Gestiona tu perfil profesional',
    'candidateProfile.photo': 'Foto del candidato',
    'candidateProfile.name': 'Nombre del candidato',
    'candidateProfile.title_field': 'Título del candidato',
    'candidateProfile.bio': 'Biografía',
    'candidateProfile.skills': 'Habilidades',
    'candidateProfile.education': 'Educación',
    'candidateProfile.experience': 'Experiencia',
    'candidateProfile.languages': 'Idiomas',
    'candidateProfile.video': 'Video del candidato',
    'candidateProfile.uploadPhoto': 'Subir foto',
    'candidateProfile.uploadVideo': 'Subir video',
    'candidateProfile.saveSuccess': '¡Perfil del candidato guardado con éxito!',
    // Home/Feed
    'home.searchPlaceholder': 'Buscar empleos...',
    'home.filterButton': 'Filtrar',
    'home.loginPrompt': 'Por favor inicia sesión para ver empleos',
    'home.loginSubtitle': 'Inicia sesión para explorar oportunidades de empleo',
    'home.loginButton': 'Iniciar sesión',
    'home.signUpButton': 'Registrarse',
    // Filters
    'filter.title': 'Filtros de empleo',
    'filter.videoType': 'Tipo de video',
    'filter.allVideos': 'Todos los videos',
    'filter.jobOffers': 'Solo ofertas de trabajo',
    'filter.candidateVideos': 'Solo videos de candidatos',
    'filter.jobType': 'Tipo de empleo',
    'filter.contractType': 'Tipo de contrato',
    'filter.workLocation': 'Tipo de ubicación de trabajo',
    'filter.salary': 'Salario',
    'filter.salaryPeriod': 'Período de salario',
    'filter.languages': 'Idiomas',
    'filter.otherPreferences': 'Otras preferencias',
    'filter.dailyNotification': 'Notificación diaria',
    'filter.dailyNotificationDesc': 'Recibir una notificación diaria basada en tus criterios de búsqueda',
    'filter.reset': 'Restablecer',
    'filter.apply': 'Aplicar filtros',
    'filter.saveFilters': 'Guardar filtros',
    'filter.allWorkTypes': 'Todos los tipos',
    'filter.allLocations': 'Todas las ubicaciones',
    'filter.fullTime': 'Tiempo completo',
    'filter.partTime': 'Tiempo parcial',
    'filter.consultant': 'Consultor',
    'filter.intern': 'Pasante',
    'filter.permanent': 'Permanente',
    'filter.temporary': 'Temporal',
    'filter.freelance': 'Freelance',
    'filter.onSite': 'Presencial',
    'filter.remote': 'Remoto',
    'filter.hybrid': 'Híbrido',
    'filter.perHour': 'Por hora',
    'filter.perDay': 'Por día',
    'filter.perMonth': 'Por mes',
    'filter.perYear': 'Por año',
    // My Jobs/Offers
    'myJobs.title': 'Mis empleos',
    'myJobs.loginPrompt': 'Por favor inicia sesión para ver tus empleos',
    'myJobs.noJobs': 'No se encontraron empleos',
    'myJobs.openToApply': 'Abierto a aplicaciones',
    'myJobs.edit': 'Editar',
    'myJobs.delete': 'Eliminar',
    'myJobs.myApplications': 'Mis aplicaciones',
    'myJobs.myResumes': 'Mis currículums',
    // Messages
    'messages.title': 'Mensajes',
    'messages.loginPrompt': 'Por favor inicia sesión para ver mensajes',
    'messages.noMessages': 'Sin mensajes',
    'messages.loginRequired': 'Por favor inicia sesión para ver mensajes',
    'messages.loginSubtitle': 'Inicia sesión para acceder a tus conversaciones',
    'messages.noMessagesSubtitle': 'Comienza a conectar con reclutadores o candidatos',
    'messages.userNotAvailable': 'Usuario no disponible',
    'messages.chatNotConnected': 'Chat no conectado. Por favor, inténtalo de nuevo.',
    'messages.failedToCreateChat': 'Error al crear el chat. Por favor, inténtalo de nuevo.',
    'myJobs.loginRequired': 'Por favor inicia sesión para ver tus empleos',
    'myJobs.loginSubtitle': 'Inicia sesión para acceder a tus empleos guardados y aplicados',
    // Contacts
    'contacts.userNotAvailable': 'Usuario no disponible',
    'contacts.addedSuccessfully': 'Contacto añadido con éxito',
    'contacts.alreadyExists': 'El contacto ya existe',
    'contacts.failedToAdd': 'Error al añadir contacto',
    // Common (info)
    'common.info': 'Información',
    // Chat
    'chat.deleteChat': 'Eliminar chat',
    'chat.deleteChatConfirm': '¿Estás seguro de que quieres eliminar este chat? Esta acción no se puede deshacer.',
    'chat.deleteError': 'Error al eliminar el chat',
    'chat.pin': 'Fijar',
    'chat.unpin': 'Desfijar',
    // Post
    'post.title': 'Publicar',
    'post.loginPrompt': 'Por favor inicia sesión para publicar',
    'post.loginRequired': 'Por favor inicia sesión para publicar',
    'post.loginSubtitle': 'Inicia sesión para crear tu perfil o publicar ofertas de empleo',
    'post.record': 'Grabar video',
    'post.upload': 'Subir video',
    'post.continue': 'Continuar',
    'post.skip': 'Omitir',
    'post.publish': 'Publicar',
    'post.saveAsDraft': 'Guardar como borrador',
    'post.whatToCreate': '¿Qué te gustaría crear?',
    'post.selectOption': 'Selecciona una opción para comenzar',
    'post.postJobOffer': 'Publicar oferta de empleo',
    'post.postJobOfferDesc': 'Crea una oferta de empleo en video para atraer a los mejores candidatos',
    'post.postVideoContent': 'Publicar contenido de video',
    'post.postVideoContentRecruiter': 'Mi Empresa',
    'post.postVideoContentCandidate': 'Mis Habilidades',
    'post.postVideoContentRecruiterDesc': 'Comparte la cultura de la empresa, consejos o insights del sector',
    'post.postVideoContentCandidateDesc': 'Muestra tus habilidades, proyectos o trayectoria profesional',
    'post.addCV': 'Agregar CV',
    'post.addCVDesc': 'Sube tu CV y deja que la IA cree tu perfil profesional',
    'post.uploadVideo': 'Subir video',
    'post.reuploadVideo': 'Volver a subir video',
    'post.recordAgain': 'Reintentar',
    'post.recordVideoOffer': 'Grabar video de oferta',
    'post.recordVideoOfferDesc': 'Crea un video corto para presentar tu oferta de empleo (máx. 60 segundos)',
    'post.pickAFrame': 'Elegir portada',
    'post.captureThisFrame': 'Establecer como portada',
    'post.firstFrame': 'Primer fotograma',
    'post.uploadCover': 'Subir portada',
    'post.noCoverSelected': 'Sin portada seleccionada',
    // Applicants
    'applicants.title': 'Candidatos',
    'applicants.count': '{count} candidatos',
    'applicants.noApplicants': 'Aún no hay candidatos',
    'applicants.name': 'Nombre',
    'applicants.appliedDate': 'Solicitud',
    'applicants.matchScore': 'Puntuación de coincidencia IA',
    'applicants.resumeDetail': 'Detalle del currículum',
    'applicants.resumeVideo': 'Video currículum',
    'applicants.resumeText': 'Texto del currículum',
    'applicants.viewCount': 'Número de vistas',
    'applicants.viewDuration': 'Duración de visualización',
    'applicants.viewProfile': 'Ver perfil',
    'applicants.reject': 'Rechazar',
    'applicants.approve': 'Aprobar',
    'applicants.message': 'Mensaje',
    'applicants.addFriend': 'Agregar amigo',
    // CV & Resume
    'cv.uploadTitle': 'Subir tu CV',
    'cv.uploadSubtitle': 'Sube tu CV y deja que la IA lo analice para crear tu perfil profesional',
    'cv.tapToUpload': 'Toca para subir tu CV',
    'cv.supportedFormats': 'Formato compatible: PDF',
    'cv.changeFile': 'Cambiar archivo',
    'cv.analyzingCV': 'Analizando tu CV...',
    'cv.analyzeCV': 'Analizar CV',
    'cv.skipUpload': 'Omitir',
    'cv.tips': 'Consejos',
    'cv.tip1': 'Asegúrate de que tu CV esté actualizado',
    'cv.tip2': 'Incluye tu información de contacto',
    'cv.tip3': 'Destaca tus habilidades y experiencia clave',
    'cv.noFileSelected': 'Ningún archivo seleccionado',
    'cv.pleaseUploadCV': 'Por favor sube tu CV para continuar',
    'cv.analysisComplete': '¡Análisis de CV completo! Revisa y edita tu perfil.',
    // My Jobs
    'myJobs.applications': 'Solicitudes',
    'myJobs.resumes': 'Currículums',
    'myJobs.mySkills': 'Habilidades',
    'myJobs.offers': 'Ofertas',
    'myJobs.company': 'Empresa',
    'myJobs.candidates': 'Candidatos',
    'myJobs.noApplications': 'Aún no hay solicitudes',
    'myJobs.noResumes': 'Aún no hay currículums',
    'myJobs.noSkillsVideos': 'Aún no hay videos de habilidades',
    'myJobs.noCompanyVideos': 'Aún no hay videos de empresa',
    'myJobs.noCandidates': 'Aún no hay candidatos',
    'myJobs.createResume': 'Crear currículum',
    'myJobs.createSkillsVideo': 'Crear video de habilidades',
    'myJobs.createCompanyVideo': 'Crear video de empresa',
    'myJobs.searchCandidates': 'Buscar por nombre, formación, habilidades...',
    'myJobs.appliedPosition': 'Puesto solicitado',
    'myJobs.aiMatchScore': 'Coincidencia IA',
    // Company detail
    'company.visitCompany': 'Visitar empresa',
    'company.recruiterProfile': 'Perfil del reclutador',
    'company.jobOffers': 'Ofertas de empleo',
    'company.companyVideos': 'Videos de empresa',
    'company.noVideosYet': 'Aún no hay videos',
    'company.deleteConfirmTitle': '¿Eliminar video de empresa?',
    'company.deleteConfirmMessage': 'Esto eliminará permanentemente este video de empresa y todos los datos asociados. Esta acción no se puede deshacer.',
    'company.deleted': 'Video de empresa eliminado',
    'company.deleteError': 'Error al eliminar. Por favor intenta de nuevo.',
    // Apply
    'apply.title': 'Solicitar empleo',
    'apply.selectResume': 'Selecciona un currículum para solicitar',
    'apply.noResumesAvailable': 'No hay currículums disponibles',
    'apply.createResumeFirst': 'Por favor crea un currículum primero',
    'apply.submit': 'Enviar solicitud',
    'apply.applicationSubmitted': '¡Solicitud enviada con éxito!',
    'apply.screeningQuestions': 'Preguntas de selección',
    'apply.screeningQuestionsHint': 'Por favor responde las siguientes preguntas del reclutador',
    'apply.yourAnswer': 'Tu respuesta...',
    'apply.pleaseAnswerAllQuestions': 'Por favor responde todas las preguntas de selección',
    // CV Steps
    'cvSteps.experience': 'Experiencia laboral',
    'cvSteps.education': 'Educación',
    'cvSteps.languages': 'Idiomas',
    'cvSteps.bio': 'Bio',
    'cvSteps.video': 'Video',
    'cvSteps.questions': 'Preguntas',
    'cvSteps.verification': 'Verificación',
    'cvSteps.finish': 'Finalizar',
    'cvSteps.addExperience': 'Agregar experiencia',
    'cvSteps.addEducation': 'Agregar educación',
    'cvSteps.addLanguage': 'Agregar idioma',
    'cvSteps.jobTitle': 'Título del puesto',
    'cvSteps.company': 'Empresa',
    'cvSteps.location': 'Ubicación',
    'cvSteps.startDate': 'Fecha de inicio',
    'cvSteps.endDate': 'Fecha de fin',
    'cvSteps.current': 'Actualmente trabajo aquí',
    'cvSteps.description': 'Descripción',
    'cvSteps.school': 'Escuela',
    'cvSteps.degree': 'Título',
    'cvSteps.field': 'Campo de estudio',
    'cvSteps.language': 'Idioma',
    'cvSteps.proficiency': 'Nivel',
    'cvSteps.generateBio': 'Generar bio con IA',
    'cvSteps.generatingBio': 'Generando bio...',
    'cvSteps.bioGenerated': '¡Bio generada con éxito!',
    'cvSteps.recordVideo': 'Grabar video',
    'cvSteps.uploadVideo': 'Subir video',
    'cvSteps.optional': 'Opcional',
    'cvSteps.question': 'Pregunta',
    'cvSteps.answer': 'Respuesta',
    'cvSteps.reviewInfo': 'Revisa tu información',
    'cvSteps.publish': 'Publicar currículum',
    'cvSteps.saveAsDraft': 'Guardar como borrador',
    'cvSteps.congratulations': '¡Felicitaciones!',
    'cvSteps.resumeCreated': 'Tu currículum ha sido creado con éxito',
    'cvSteps.viewResume': 'Ver currículum',
    'cvSteps.createAnother': 'Crear otro',
    'cvSteps.continue': 'Continuar',
    'cvSteps.back': 'Atrás',
    'cvSteps.skip': 'Omitir',
    // Company Profile (additional)
    'companyProfile.namePlaceholder': 'ej. Tech Corp Inc.',
    'companyProfile.websitePlaceholder': 'ej. https://techcorp.com',
    'companyProfile.descriptionPlaceholder': 'Cuéntale a los candidatos sobre tu empresa...',
    'companyProfile.visionPlaceholder': 'Comparte la visión y misión de tu empresa...',
    'companyProfile.addressPlaceholder': 'ej. 123 Calle Principal, Toronto, ON',
    'companyProfile.contactPlaceholder': 'ej. contact@techcorp.com o +1 234 567 8900',
    'companyProfile.videoSelected': 'Video seleccionado',
    'companyProfile.permissionNeeded': 'Permiso requerido',
    'companyProfile.permissionRequired': 'Permiso requerido',
    'companyProfile.photoPermission': 'Se requiere permiso de la biblioteca de fotos',
    'companyProfile.logoPermission': 'Se requiere permiso de la biblioteca de fotos para subir el logo',
    'companyProfile.videoPermission': 'Se requiere permiso de la biblioteca de videos',
    'companyProfile.saveFailed': 'Error al guardar el perfil de la empresa',
    'companyProfile.nameRequired': 'El nombre de la empresa es requerido',
    'companyProfile.logoUploadFailed': 'Error al subir el logo. Por favor intenta de nuevo.',
    'companyProfile.incompleteTitle': 'Completar perfil de la empresa',
    'companyProfile.incompleteMessage': '¡Tu oferta de empleo ha sido publicada! Para hacerla más atractiva para los candidatos, por favor completa tu perfil de empresa.',
    'companyProfile.setupNow': 'Configurar ahora',
    'companyProfile.later': 'Más tarde',
    'companyProfile.requiredTitle': 'Perfil de empresa requerido',
    'companyProfile.requiredMessage': 'Por favor completa tu perfil de empresa antes de publicar ofertas de empleo o videos de empresa.',
    'companyProfile.fillNow': 'Completar ahora',
    // Candidate Profile (additional)
    'candidateProfile.namePlaceholder': 'ej. Juan García',
    'candidateProfile.titlePlaceholder': 'ej. Ingeniero de software',
    'candidateProfile.bioPlaceholder': 'Cuéntale a los reclutadores sobre ti...',
    'candidateProfile.skillsPlaceholder': 'ej. JavaScript, React, Node.js',
    'candidateProfile.educationPlaceholder': 'ej. Licenciatura en Informática',
    'candidateProfile.experiencePlaceholder': 'ej. 5 años en desarrollo de software',
    'candidateProfile.languagesPlaceholder': 'ej. Inglés, Francés, Español',
    'candidateProfile.videoSelected': 'Video seleccionado',
    'candidateProfile.permissionNeeded': 'Permiso requerido',
    'candidateProfile.permissionRequired': 'Permiso requerido',
    'candidateProfile.photoPermission': 'Se requiere permiso de la biblioteca de fotos',
    'candidateProfile.videoPermission': 'Se requiere permiso de la biblioteca de videos',
    'candidateProfile.saveFailed': 'Error al guardar el perfil del candidato',
    'candidateProfile.nameRequired': 'El nombre es requerido',
    'candidateProfile.videoReady': 'Video listo para subir',
    'candidateProfile.videoUploadFailed': 'Error al subir el video. Por favor intenta de nuevo.',
    'candidateProfile.compressing': 'Comprimiendo',
    'candidateProfile.compressingHint': 'Optimizando calidad y tamaño del video...',
    'candidateProfile.uploadingHint': 'Subiendo al almacenamiento en la nube...',
    'candidateProfile.recordVideo': 'Grabar video',
    'candidateProfile.selectVideoOption': 'Agregar video',
    // Company Profile
    'companyProfile.recordVideo': 'Grabar video',
    'companyProfile.selectVideoOption': 'Agregar video',
    // My Account
    'myAccount.fullName': 'Nombre completo',
    'myAccount.accountType': 'Tipo de cuenta',
    'myAccount.email': 'Correo electrónico',
    'myAccount.phone': 'Número de teléfono',
    'myAccount.address': 'Dirección',
    'myAccount.notSet': 'No establecido',
    'myAccount.edit': 'Editar',
    'myAccount.enterValue': 'Ingrese un valor',
    'myAccount.permissionNeeded': 'Permiso requerido',
    'myAccount.photoPermission': 'Se requiere permiso de la biblioteca de fotos',
    'myAccount.photoUpdated': 'Foto de perfil actualizada',
    'myAccount.photoFailed': 'Error al actualizar la foto de perfil',
    'myAccount.updateFailed': 'Error al actualizar el perfil',
    'myAccount.changePassword': 'Cambiar contraseña',
    // Change Password
    'changePassword.title': 'Cambiar contraseña',
    'changePassword.currentPassword': 'Ingrese la contraseña actual',
    'changePassword.newPassword': 'Ingrese la nueva contraseña',
    'changePassword.confirmPassword': 'Confirme la nueva contraseña',
    'changePassword.success': 'Contraseña cambiada con éxito',
    'changePassword.errorEmpty': 'Todos los campos son obligatorios',
    'changePassword.errorMismatch': 'Las nuevas contraseñas no coinciden',
    'changePassword.errorComplexity': 'La contraseña debe tener al menos 8 caracteres y contener al menos 2 de: letras, números, caracteres especiales',
    'changePassword.errorCurrentPassword': 'La contraseña actual es incorrecta',
    'changePassword.errorNetwork': 'Error de red. Por favor, inténtelo de nuevo más tarde',
    'changePassword.saving': 'Guardando...',
    // Settings
    'settings.title': 'Configuración',
    'settings.notifications': 'Notificaciones',
    'settings.allowCommunications': 'Permitir comunicaciones por',
    'settings.email': 'Correo electrónico',
    'settings.notifyProfileViews': 'Notificarme cuando un reclutador ha visto mi perfil',
    'settings.notifyNewJobs': 'Permitir notificaciones para nuevas ofertas de trabajo',
    'settings.savedApplied': 'Ofertas guardadas y aplicadas',
    'settings.autoPlayVideos': 'Reproducción automática de videos',
    'settings.neverAutoPlay': 'Nunca iniciar videos automáticamente',
    'settings.wifiOnly': 'Solo conexión Wi-Fi',
    'settings.mobileAndWifi': 'Con datos móviles y conexiones Wi-Fi',
    'settings.visualEffects': 'Efectos visuales',
    'settings.blurEffect': 'Efecto de desenfoque',
    'settings.blurEffectDescription': 'Mostrar efecto de desenfoque en la superposición de video a pantalla completa',
    // Dropdown
    'dropdown.allWorkTypes': 'Todos los tipos',
    'dropdown.allLocations': 'Todas las ubicaciones',
    'dropdown.searchCity': 'Buscar ciudad...',
    // Common (additional)
    'common.saveChanges': 'Guardar cambios',
    'common.ok': 'OK',
    'common.notice': 'Aviso',
    // Job Details Page
    'job.location': 'Ubicación',
    'job.jobType': 'Tipo de trabajo',
    'job.remoteType': 'Tipo de remoto',
    'job.salary': 'Salario',
    'job.description': 'Descripción del trabajo',
    'job.requiredSkills': 'Habilidades requeridas',
    'job.experienceRequired': 'Experiencia requerida',
    'job.aboutCompany': 'Sobre la empresa',
    'job.applyNow': 'Aplicar ahora',
    'job.edit': 'Editar',
    'job.editJobOffer': 'Editar oferta de empleo',
    'job.workLocationType': 'Ubicación de trabajo',
    'job.title': 'Título del puesto',
    'job.details': 'Detalles del trabajo',
    'job.onlyCandidatesCanApply': 'Solo los candidatos pueden postularse',
    // My Skill
    'skill.chatMe': 'Contáctame',
    'skill.skillType': 'Tipo de habilidad',
    'skill.skillDescription': 'Descripción de la habilidad',
    'skill.workPreference': 'Preferencia de trabajo',
    'skill.workExperience': 'Experiencia laboral',
    'skill.viewProfile': 'Ver perfil',
    'skill.mySkill': 'Mi habilidad',
    'skill.skillEditor': 'Editor de habilidad',
    'skill.recordVideo': 'Grabar video',
    'skill.uploadVideo': 'Subir video',
    'skill.skillTitle': 'Título de habilidad',
    'skill.skillCategory': 'Categoría de habilidad',
    'skill.skillLevel': 'Nivel de habilidad',
    'skill.tags': 'Etiquetas',
    'skill.location': 'Ubicación',
    'skill.saveChanges': 'Guardar cambios',
    'skill.deleteConfirm': 'Confirmar eliminación',
    'skill.deleteConfirmMessage': '¿Estás seguro de que deseas eliminar este video de habilidad? Esta acción no se puede deshacer.',
    'skill.editSkill': 'Editar habilidad',
    'skill.newVideoSelected': 'Nuevo video seleccionado',
    // Filter - Favorites/Bookmarks
    'filter.favoritesOnly': 'Solo favoritos',
    'filter.bookmarksOnly': 'Solo marcadores',
    // Salary Period Display
    'salary.perHour': 'Hora',
    'salary.perWeek': 'Semana',
    'salary.perMonth': 'Mes',
    'salary.perYear': 'Año',
    // Countries
    'country.canada': 'Canadá',
    'country.usa': 'EE.UU.',
    // Cities - Canada
    'city.toronto': 'Toronto',
    'city.montreal': 'Montreal',
    'city.vancouver': 'Vancouver',
    'city.calgary': 'Calgary',
    'city.ottawa': 'Ottawa',
    'city.edmonton': 'Edmonton',
    'city.winnipeg': 'Winnipeg',
    'city.quebecCity': 'Ciudad de Quebec',
    'city.halifax': 'Halifax',
    'city.victoria': 'Victoria',
    // Cities - USA
    'city.newYork': 'Nueva York',
    'city.sanFrancisco': 'San Francisco',
    'city.losAngeles': 'Los Ángeles',
    'city.chicago': 'Chicago',
    'city.boston': 'Boston',
    'city.seattle': 'Seattle',
    'city.austin': 'Austin',
    'city.denver': 'Denver',
    'city.miami': 'Miami',
    'city.atlanta': 'Atlanta',
    // Job Detail Tabs
    'jobDetail.jobOffer': 'Oferta de trabajo',
    'jobDetail.comments': 'Comentarios',
    // Search Placeholder
    'search.placeholder': 'Título del trabajo, palabras clave o empresa',
    // Auth Buttons
    'auth.loginButton': 'Iniciar sesión',
    'auth.signUpButton': 'Registrarse',
    // Badge Labels
    'badge.candidate': 'Candidato(a)',
    'badge.skills': 'Habilidades',
    // Work Location Types
    'workLocation.remote': 'En remoto',
    'workLocation.hybrid': 'Híbrido',
    'workLocation.onsite': 'Presencial',
    // Login Page
    'login.title': 'Iniciar sesión',
    'login.emailPlaceholder': 'Correo electrónico',
    'login.passwordPlaceholder': 'Contraseña',
    'login.forgotPassword': '¿Olvidaste tu contraseña?',
    'login.loginWithEmail': 'Iniciar sesión con correo',
    'login.loggingIn': 'Iniciando sesión...',
    'login.continueWithGoogle': 'Continuar con Google',
    'login.signingIn': 'Iniciando sesión...',
    'login.dontHaveAccount': '¿No tienes una cuenta?',
    'login.register': 'Registrarse',
    'login.welcomeTitle': '¡Bienvenido a JobUmi!',
    'login.welcomeSubtitle': 'Por favor selecciona cómo deseas usar la aplicación:',
    'login.findJob': 'Buscar empleo',
    'login.findJobDesc': 'Estoy buscando oportunidades de trabajo',
    'login.hireTalent': 'Contratar talento',
    'login.hireTalentDesc': 'Estoy reclutando para mi empresa',
    'login.cancel': 'Cancelar',
    // Register Page
    'register.title': 'Registro',
    'register.emailPlaceholder': 'Correo electrónico',
    'register.passwordPlaceholder': 'Contraseña (A-Z, a-z, 0-9)',
    'register.selectRole': 'Selecciona tu rol',
    'register.recruiter': 'Reclutador',
    'register.candidate': 'Candidato',
    'register.createAccount': 'Crear cuenta',
    'register.creatingAccount': 'Creando cuenta...',
    'register.signUpWithGoogle': 'Registrarse con Google',
    'register.signingUp': 'Registrando...',
    'register.alreadyHaveAccount': '¿Ya tienes una cuenta?',
    'register.login': 'Iniciar sesión',
    // Password Complexity Error
    'auth.error.passwordMinLength': 'La contraseña debe tener al menos 6 caracteres',
    'auth.error.passwordComplexity': 'La contraseña debe contener al menos una mayúscula, una minúscula y un número',
  },
  zh: {
    // Tabs
    'tab.home': '首页',
    'tab.myJobs': '我的职位',
    'tab.myOffers': '我的招聘',
    'tab.messages': '消息',
    'tab.profile': '我的',
    'tab.courses': '课程',
    'tab.profiles': '视频',
    'tab.post': '发布',
    // Courses
    'courses.chapters': '章',
    'courses.lessons': '节',
    'courses.empty': '暂无课程',
    'courses.publish': '发布课程',
    'courses.searchPlaceholder': '搜索课程...',
    'courses.loginToWatch': '登录后观看课程',
    'courses.filter.all': '全部',
    'courses.filter.free': '免费',
    'courses.filter.paid': '付费',
    'courses.category.all': '全部',
    'courses.category.interview': '面试技巧',
    'courses.category.skills': '专业技能',
    'courses.category.career': '职业发展',
    'courses.view.all': '全部课程',
    'courses.view.favorites': '已收藏',
    'courses.view.purchased': '已购买',
    // Profile Menu
    'profile.dashboard': '仪表盘',
    'profile.myAccount': '我的账户',
    'profile.settings': '系统设置',
    'profile.themeMode': '主题模式',
    'profile.plans': '订阅计划',
    'profile.termsOfUse': '使用条款',
    'profile.confidentiality': '隐私政策',
    'profile.language': '语言',
    'profile.logout': '退出登录',
    'profile.companyProfile': '公司资料',
    'profile.candidateProfile': '候选人资料',
    'profile.loginRequired': '请登录查看您的个人资料',
    'profile.loginSubtitle': '登录以访问您的账户设置',
    // Profiles
    'profiles.mySkills': '我的技能',
    'profiles.myCompanies': '我的公司',
    'profiles.noSkills': '暂无技能视频',
    'profiles.noCompanies': '暂无公司视频',
    'profiles.noVideos': '暂无视频',
    'profiles.loginToView': '登录后查看您的视频',
    'profiles.loginRequired': '请登录查看',
    'profiles.searchPlaceholder': '搜索您的视频...',
    // Theme
    'theme.option.auto': '自动（跟随系统）',
    'theme.option.light': '明亮模式',
    'theme.option.dark': '暗色模式',
    // Common
    'common.back': '返回',
    'common.save': '保存',
    'common.cancel': '取消',
    'common.continue': '继续',
    'common.skip': '跳过',
    'common.edit': '编辑',
    'common.delete': '删除',
    'common.apply': '应用',
    'common.search': '搜索',
    'common.filter': '筛选',
    'common.loading': '加载中...',
    'common.uploading': '上传中',
    'common.success': '成功',
    'common.error': '错误',
    'common.confirm': '确认',
    'common.login': '登录',
    'common.signUp': '注册',
    'common.loginRequired': '需要登录',
    'common.loginToUseFeature': '请登录以使用此功能',
    'common.loginToSave': '请登录以收藏职位',
    'common.loginToComment': '请登录以发表评论',
    'common.loginToShare': '请登录以分享',
    'common.loginToApply': '请登录以申请职位',
    'common.loginToChat': '请登录以开始聊天',
    // Auth
    'auth.login': '登录',
    'auth.register': '注册',
    'auth.signUp': '注册',
    'auth.email': '邮箱',
    'auth.password': '密码',
    'auth.passwordMin': '密码（至少6个字符）',
    'auth.selectRole': '选择您的角色',
    'auth.recruiter': '招聘方',
    'auth.candidate': '求职者',
    'auth.googleLogin': '使用 Google 继续',
    'auth.alreadyHaveAccount': '已有账户？',
    'auth.dontHaveAccount': '还没有账户？',
    'auth.loginPrompt': '登录',
    'auth.signUpPrompt': '注册',
    // Auth Errors
    'auth.error.emailRequired': '邮箱为必填项',
    'auth.error.emailInvalid': '请输入有效的邮箱地址',
    'auth.error.passwordRequired': '密码为必填项',
    'auth.error.passwordMin': '密码至少需要6个字符',
    'auth.error.emailNotRegistered': '该邮箱未注册，请先注册。',
    'auth.error.emailAlreadyRegistered': '该邮箱已注册，请登录。',
    'auth.error.incorrectPassword': '密码错误，请重试。',
    'auth.error.databaseError': '数据库连接错误，请稍后重试。',
    // Plans
    'plans.title': '选择您的计划',
    'plans.subtitle': '选择最适合您需求的计划',
    'plans.currentPlan': '当前计划',
    'plans.free.name': '免费计划',
    'plans.free.price': '免费',
    'plans.free.description': '适合探索平台的新用户。',
    'plans.free.feature1': '创建和上传视频职位/简历',
    'plans.free.feature2': '基础职位浏览和申请',
    'plans.free.feature3': '标准推荐',
    'plans.free.feature4': '基础个人资料可见性',
    'plans.free.feature5': '有限的AI辅助预览',
    'plans.plus.name': 'JobUmi Plus 计划',
    'plans.plus.price': 'CAD 9.99/月',
    'plans.plus.description': '适合希望获得更强可见性和更智能工具的活跃求职者。',
    'plans.plus.feature1': '免费计划的所有功能',
    'plans.plus.feature2': '无限AI脚本生成',
    'plans.plus.feature3': '职位搜索数据报告',
    'plans.plus.feature4': '曝光提升（3次/月）',
    'plans.premium.name': 'JobUmi Premium 计划',
    'plans.premium.price': 'CAD 14.99/月',
    'plans.premium.description': '适合竞争高质量机会的认真候选人。',
    'plans.premium.feature1': 'JobUmi Plus 的所有功能',
    'plans.premium.feature2': 'AI视频分析和建议',
    'plans.premium.feature3': '每月3次模拟面试',
    'plans.premium.feature4': '访问所有视频课程',
    'plans.plan': '计划',
    'plans.upgrade': '升级',
    'plans.subscribe': '订阅',
    'plans.alreadySubscribed': '已订阅',
    'plans.alreadySubscribedMessage': '您已经在此计划中。',
    'plans.confirmUpgrade': '确认升级',
    'plans.confirmDowngrade': '确认降级',
    'plans.confirmSubscribe': '确认订阅',
    'plans.upgradeMessage': '您将被收取',
    'plans.downgradeMessage': '您的计划将立即降级。不会退款。',
    'plans.subscribeMessage': '您将被收取',
    'plans.forUpgrade': '用于此次升级',
    'plans.upgradeSuccess': '升级成功',
    'plans.upgradedTo': '您已升级到',
    'plans.upgradeCost': '升级费用',
    'plans.downgradeSuccess': '降级成功',
    'plans.downgradedTo': '您已降级到',
    'plans.subscribeSuccess': '订阅成功',
    'plans.subscribedTo': '您现在已订阅',
    'plans.cancelTitle': '取消订阅',
    'plans.cancelMessage': '您确定要取消吗？在订阅到期之前您仍可使用。',
    'plans.confirmCancel': '是的，取消',
    'plans.cancelSuccess': '订阅已取消',
    'plans.cancelSuccessMessage': '您的订阅已取消。您仍可使用到到期日。',
    'plans.cancelSubscription': '取消订阅',
    'plans.resumeSubscription': '恢复订阅',
    'plans.resumeTitle': '恢复订阅',
    'plans.resumeMessage': '是否恢复您的订阅？您的计划将在到期日自动续订。',
    'plans.confirmResume': '是，恢复',
    'plans.resumeSuccess': '订阅已恢复',
    'plans.resumeSuccessMessage': '您的订阅已恢复，将自动续订。',
    'plans.renewsOn': '续订日期',
    'plans.expiresOn': '到期日期',
    'plans.noSubscription': '无有效订阅',
    'plans.bonusCredits': '奖励积分',
    // Credits
    'credits.balance': '积分',
    'credits.credits': '积分',
    'credits.useForAI': '用于AI功能',
    'credits.insufficientTitle': '积分不足',
    'credits.insufficientMessage': '您需要',
    'credits.toUseFeature': '来使用此功能',
    'credits.currentBalance': '当前余额',
    'credits.buyCredits': '购买积分',
    'credits.demoTitle': '演示模式',
    'credits.demoMessage': '积分购买即将推出。请联系客服获取更多积分。',
    'credits.consumeError': '积分消耗失败。请重试。',
    // Subscription Feature Gates
    'subscription.featureLockedTitle': '功能已锁定',
    'subscription.featureLockedMessage': '升级您的计划以访问此功能。',
    'subscription.upgradePlan': '升级计划',
    // Company Profile
    'companyProfile.title': '公司资料',
    'companyProfile.subtitle': '管理您的公司信息',
    'companyProfile.logo': '公司Logo',
    'companyProfile.name': '公司名称',
    'companyProfile.website': '公司网站',
    'companyProfile.description': '公司简介',
    'companyProfile.vision': '公司愿景',
    'companyProfile.address': '公司地址',
    'companyProfile.contact': '联系方式',
    'companyProfile.video': '公司视频',
    'companyProfile.uploadLogo': '上传Logo',
    'companyProfile.uploadVideo': '上传视频',
    'companyProfile.saveSuccess': '公司资料保存成功！',
    'companyProfile.videoReady': '视频已准备好上传',
    'companyProfile.videoUploadFailed': '视频上传失败，请重试。',
    // Candidate Profile
    'candidateProfile.title': '候选人资料',
    'candidateProfile.subtitle': '管理您的职业资料',
    'candidateProfile.photo': '个人照片',
    'candidateProfile.name': '姓名',
    'candidateProfile.title_field': '职位头衔',
    'candidateProfile.bio': '个人简介',
    'candidateProfile.skills': '技能',
    'candidateProfile.education': '教育背景',
    'candidateProfile.experience': '工作经验',
    'candidateProfile.languages': '语言能力',
    'candidateProfile.video': '个人视频',
    'candidateProfile.uploadPhoto': '上传照片',
    'candidateProfile.uploadVideo': '上传视频',
    'candidateProfile.saveSuccess': '候选人资料保存成功！',
    // Home/Feed
    'home.searchPlaceholder': '搜索职位...',
    'home.filterButton': '筛选',
    'home.loginPrompt': '请登录以查看职位',
    'home.loginSubtitle': '登录以浏览职位机会',
    'home.loginButton': '登录',
    'home.signUpButton': '注册',
    // Filters
    'filter.title': '职位筛选',
    'filter.videoType': '视频类型',
    'filter.allVideos': '所有视频',
    'filter.jobOffers': '仅职位视频',
    'filter.candidateVideos': '仅候选人视频',
    'filter.jobType': '职位类型',
    'filter.contractType': '合同类型',
    'filter.workLocation': '工作地点类型',
    'filter.salary': '薪资',
    'filter.salaryPeriod': '薪资周期',
    'filter.languages': '语言',
    'filter.otherPreferences': '其他偏好',
    'filter.dailyNotification': '每日通知',
    'filter.dailyNotificationDesc': '根据您的搜索条件接收每日通知',
    'filter.reset': '重置',
    'filter.apply': '应用筛选',
    'filter.saveFilters': '保存筛选',
    'filter.allWorkTypes': '所有工作类型',
    'filter.allLocations': '所有地点',
    'filter.fullTime': '全职',
    'filter.partTime': '兼职',
    'filter.consultant': '顾问',
    'filter.intern': '实习生',
    'filter.permanent': '永久',
    'filter.temporary': '临时',
    'filter.freelance': '自由职业',
    'filter.onSite': '现场',
    'filter.remote': '远程',
    'filter.hybrid': '混合',
    'filter.perHour': '每小时',
    'filter.perDay': '每天',
    'filter.perMonth': '每月',
    'filter.perYear': '每年',
    // My Jobs/Offers
    'myJobs.title': '我的职位',
    'myJobs.loginPrompt': '请登录以查看您的职位',
    'myJobs.noJobs': '未找到职位',
    'myJobs.openToApply': '开放申请',
    'myJobs.edit': '编辑',
    'myJobs.delete': '删除',
    'myJobs.myApplications': '我的申请',
    'myJobs.myResumes': '我的简历',
    // Messages
    'messages.title': '消息',
    'messages.loginPrompt': '请登录以查看消息',
    'messages.noMessages': '暂无消息',
    'messages.loginRequired': '请登录以查看消息',
    'messages.loginSubtitle': '登录以访问您的对话',
    'messages.noMessagesSubtitle': '开始与招聘者或候选人联系',
    'messages.userNotAvailable': '用户不可用',
    'messages.chatNotConnected': '聊天未连接，请重试',
    'messages.failedToCreateChat': '创建聊天失败，请重试',
    'myJobs.loginRequired': '请登录以查看您的职位',
    'myJobs.loginSubtitle': '登录以访问您保存和申请的职位',
    // Contacts
    'contacts.userNotAvailable': '用户不可用',
    'contacts.addedSuccessfully': '联系人添加成功',
    'contacts.alreadyExists': '联系人已存在',
    'contacts.failedToAdd': '添加联系人失败',
    // Common (info)
    'common.info': '提示',
    // Chat
    'chat.deleteChat': '删除聊天',
    'chat.deleteChatConfirm': '确定要删除这个聊天吗？此操作无法撤销。',
    'chat.deleteError': '删除聊天失败',
    'chat.pin': '置顶',
    'chat.unpin': '取消置顶',
    // Post
    'post.title': '发布',
    'post.loginPrompt': '请登录以发布',
    'post.loginRequired': '请登录以发布',
    'post.loginSubtitle': '登录以创建您的个人资料或发布职位',
    'post.record': '录制视频',
    'post.upload': '上传视频',
    'post.continue': '继续',
    'post.skip': '跳过',
    'post.publish': '发布',
    'post.saveAsDraft': '保存为草稿',
    'post.whatToCreate': '您想创建什么？',
    'post.selectOption': '选择一个选项开始',
    'post.postJobOffer': '发布职位',
    'post.postJobOfferDesc': '创建视频职位招聘，吸引最优秀的候选人',
    'post.postVideoContent': '发布视频内容',
    'post.postVideoContentRecruiter': '我的公司',
    'post.postVideoContentCandidate': '我的技能',
    'post.postVideoContentRecruiterDesc': '分享公司文化、行业见解或招聘技巧',
    'post.postVideoContentCandidateDesc': '展示您的技能、项目或职业经历',
    'post.addCV': '添加简历',
    'post.addCVDesc': '上传您的简历，让AI创建您的专业档案',
    'post.uploadVideo': '上传视频',
    'post.reuploadVideo': '重新上传视频',
    'post.recordAgain': '重新录制',
    'post.recordVideoOffer': '录制职位视频',
    'post.recordVideoOfferDesc': '录制一段短视频来介绍您的职位（最长60秒）',
    'post.pickAFrame': '选择封面',
    'post.captureThisFrame': '设为封面',
    'post.firstFrame': '选择第一帧',
    'post.uploadCover': '上传封面',
    'post.noCoverSelected': '未选择封面',
    // Applicants
    'applicants.title': '应聘者',
    'applicants.count': '{count} 位应聘者',
    'applicants.noApplicants': '暂无应聘者',
    'applicants.name': '姓名',
    'applicants.appliedDate': '应聘时间',
    'applicants.matchScore': 'AI匹配度',
    'applicants.resumeDetail': '简历详情',
    'applicants.resumeVideo': '简历视频',
    'applicants.resumeText': '简历文本',
    'applicants.viewCount': '查看次数',
    'applicants.viewDuration': '查看时长',
    'applicants.viewProfile': '查看资料',
    'applicants.reject': '拒绝',
    'applicants.approve': '通过初审',
    'applicants.message': '对话沟通',
    'applicants.addFriend': '添加好友',
    // CV & Resume
    'cv.uploadTitle': '上传简历',
    'cv.uploadSubtitle': '上传您的简历，让AI分析并创建您的专业档案',
    'cv.tapToUpload': '点击上传简历',
    'cv.supportedFormats': '支持格式：PDF',
    'cv.changeFile': '更换文件',
    'cv.analyzingCV': '正在分析简历...',
    'cv.analyzeCV': '分析简历',
    'cv.skipUpload': '跳过',
    'cv.tips': '提示',
    'cv.tip1': '确保简历是最新的',
    'cv.tip2': '包含联系方式',
    'cv.tip3': '突出关键技能和经验',
    'cv.noFileSelected': '未选择文件',
    'cv.pleaseUploadCV': '请上传简历以继续',
    'cv.analysisComplete': '简历分析完成！请查看并编辑您的档案。',
    // My Jobs
    'myJobs.applications': '我的申请',
    'myJobs.resumes': '我的简历',
    'myJobs.mySkills': '我的技能',
    'myJobs.offers': '招聘信息',
    'myJobs.company': '公司视频',
    'myJobs.candidates': '应聘者',
    'myJobs.noApplications': '暂无申请',
    'myJobs.noResumes': '暂无简历',
    'myJobs.noSkillsVideos': '暂无技能视频',
    'myJobs.noCompanyVideos': '暂无公司视频',
    'myJobs.noCandidates': '暂无应聘者',
    'myJobs.createResume': '创建简历',
    'myJobs.createSkillsVideo': '创建技能视频',
    'myJobs.createCompanyVideo': '创建公司视频',
    'myJobs.searchCandidates': '搜索姓名、学历、技能...',
    'myJobs.appliedPosition': '应聘职位',
    'myJobs.aiMatchScore': 'AI匹配度',
    // Company detail
    'company.visitCompany': '访问公司',
    'company.recruiterProfile': '招聘者资料',
    'company.jobOffers': '招聘信息',
    'company.companyVideos': '公司视频',
    'company.noVideosYet': '暂无视频',
    'company.deleteConfirmTitle': '删除公司视频？',
    'company.deleteConfirmMessage': '此操作将永久删除此公司视频及相关数据，此操作无法撤销。',
    'company.deleted': '公司视频已删除',
    'company.deleteError': '删除失败，请重试。',
    // Apply
    'apply.title': '申请职位',
    'apply.selectResume': '选择要投递的简历',
    'apply.noResumesAvailable': '暂无可用简历',
    'apply.createResumeFirst': '请先创建简历',
    'apply.submit': '提交申请',
    'apply.applicationSubmitted': '申请提交成功！',
    'apply.screeningQuestions': '筛选问题',
    'apply.screeningQuestionsHint': '请回答招聘者提出的以下问题',
    'apply.yourAnswer': '请输入您的答案...',
    'apply.pleaseAnswerAllQuestions': '请回答所有筛选问题',
    // CV Steps
    'cvSteps.experience': '工作经验',
    'cvSteps.education': '教育经历',
    'cvSteps.languages': '语言能力',
    'cvSteps.bio': '个人简介',
    'cvSteps.video': '介绍视频',
    'cvSteps.questions': '问题回答',
    'cvSteps.verification': '信息验证',
    'cvSteps.finish': '完成',
    'cvSteps.addExperience': '添加工作经验',
    'cvSteps.addEducation': '添加教育经历',
    'cvSteps.addLanguage': '添加语言',
    'cvSteps.jobTitle': '职位名称',
    'cvSteps.company': '公司',
    'cvSteps.location': '地点',
    'cvSteps.startDate': '开始日期',
    'cvSteps.endDate': '结束日期',
    'cvSteps.current': '目前在职',
    'cvSteps.description': '描述',
    'cvSteps.school': '学校',
    'cvSteps.degree': '学位',
    'cvSteps.field': '专业',
    'cvSteps.language': '语言',
    'cvSteps.proficiency': '熟练程度',
    'cvSteps.generateBio': '生成AI简介',
    'cvSteps.generatingBio': '正在生成简介...',
    'cvSteps.bioGenerated': '简介生成成功！',
    'cvSteps.recordVideo': '录制视频',
    'cvSteps.uploadVideo': '上传视频',
    'cvSteps.optional': '可选',
    'cvSteps.question': '问题',
    'cvSteps.answer': '回答',
    'cvSteps.reviewInfo': '检查您的信息',
    'cvSteps.publish': '发布简历',
    'cvSteps.saveAsDraft': '保存为草稿',
    'cvSteps.congratulations': '恭喜！',
    'cvSteps.resumeCreated': '您的简历已成功创建',
    'cvSteps.viewResume': '查看简历',
    'cvSteps.createAnother': '创建另一个',
    'cvSteps.continue': '继续',
    'cvSteps.back': '返回',
    'cvSteps.skip': '跳过',
    // Company Profile (additional)
    'companyProfile.namePlaceholder': '例如：科技公司',
    'companyProfile.websitePlaceholder': '例如：https://techcorp.com',
    'companyProfile.descriptionPlaceholder': '向候选人介绍您的公司...',
    'companyProfile.visionPlaceholder': '分享您公司的愿景和使命...',
    'companyProfile.addressPlaceholder': '例如：北京市朝阳区建国路123号',
    'companyProfile.contactPlaceholder': '例如：contact@techcorp.com 或 +86 123 4567 8900',
    'companyProfile.videoSelected': '已选择视频',
    'companyProfile.permissionNeeded': '需要权限',
    'companyProfile.permissionRequired': '需要权限',
    'companyProfile.photoPermission': '需要相册访问权限',
    'companyProfile.logoPermission': '需要相册访问权限以上传Logo',
    'companyProfile.videoPermission': '需要视频库访问权限',
    'companyProfile.saveFailed': '保存公司资料失败',
    'companyProfile.nameRequired': '公司名称为必填项',
    'companyProfile.logoUploadFailed': 'Logo上传失败，请重试。',
    'companyProfile.incompleteTitle': '完善公司资料',
    'companyProfile.incompleteMessage': '您的职位已发布成功！为了让职位对候选人更有吸引力，请完善您的公司资料。',
    'companyProfile.setupNow': '立即设置',
    'companyProfile.later': '稍后',
    'companyProfile.requiredTitle': '需要填写公司资料',
    'companyProfile.requiredMessage': '请先填写公司资料，然后再发布招聘视频或公司视频。',
    'companyProfile.fillNow': '立即填写',
    // Candidate Profile (additional)
    'candidateProfile.namePlaceholder': '例如：张三',
    'candidateProfile.titlePlaceholder': '例如：软件工程师',
    'candidateProfile.bioPlaceholder': '向招聘者介绍您自己...',
    'candidateProfile.skillsPlaceholder': '例如：JavaScript, React, Node.js',
    'candidateProfile.educationPlaceholder': '例如：计算机科学学士',
    'candidateProfile.experiencePlaceholder': '例如：5年软件开发经验',
    'candidateProfile.languagesPlaceholder': '例如：英语、法语、西班牙语',
    'candidateProfile.videoSelected': '已选择视频',
    'candidateProfile.permissionNeeded': '需要权限',
    'candidateProfile.permissionRequired': '需要权限',
    'candidateProfile.photoPermission': '需要相册访问权限',
    'candidateProfile.videoPermission': '需要视频库访问权限',
    'candidateProfile.saveFailed': '保存候选人资料失败',
    'candidateProfile.nameRequired': '姓名为必填项',
    'candidateProfile.videoReady': '视频已准备好上传',
    'candidateProfile.videoUploadFailed': '视频上传失败，请重试。',
    'candidateProfile.compressing': '压缩中',
    'candidateProfile.compressingHint': '正在优化视频质量和大小...',
    'candidateProfile.uploadingHint': '正在上传到云存储...',
    'candidateProfile.recordVideo': '录制视频',
    'candidateProfile.selectVideoOption': '添加视频',
    // Company Profile
    'companyProfile.recordVideo': '录制视频',
    'companyProfile.selectVideoOption': '添加视频',
    // My Account
    'myAccount.fullName': '姓名',
    'myAccount.accountType': '账户类型',
    'myAccount.email': '电子邮箱',
    'myAccount.phone': '电话号码',
    'myAccount.address': '地址',
    'myAccount.notSet': '未设置',
    'myAccount.edit': '编辑',
    'myAccount.enterValue': '请输入',
    'myAccount.permissionNeeded': '需要权限',
    'myAccount.photoPermission': '需要相册访问权限',
    'myAccount.photoUpdated': '头像已更新',
    'myAccount.photoFailed': '更新头像失败',
    'myAccount.updateFailed': '更新资料失败',
    'myAccount.changePassword': '修改密码',
    // Change Password
    'changePassword.title': '修改密码',
    'changePassword.currentPassword': '输入当前密码',
    'changePassword.newPassword': '输入新密码',
    'changePassword.confirmPassword': '确认新密码',
    'changePassword.success': '密码修改成功',
    'changePassword.errorEmpty': '所有字段均为必填项',
    'changePassword.errorMismatch': '两次输入的新密码不一致',
    'changePassword.errorComplexity': '密码长度至少8位，且需包含字母、数字、特殊字符中的至少两种',
    'changePassword.errorCurrentPassword': '当前密码不正确',
    'changePassword.errorNetwork': '网络错误，请稍后重试',
    'changePassword.saving': '保存中...',
    // Settings
    'settings.title': '系统设置',
    'settings.notifications': '通知设置',
    'settings.allowCommunications': '允许通过以下方式联系',
    'settings.email': '电子邮件',
    'settings.notifyProfileViews': '当招聘者查看我的资料时通知我',
    'settings.notifyNewJobs': '允许新职位通知',
    'settings.savedApplied': '已保存和已申请的职位',
    'settings.autoPlayVideos': '自动播放视频',
    'settings.neverAutoPlay': '从不自动播放视频',
    'settings.wifiOnly': '仅在Wi-Fi连接时',
    'settings.mobileAndWifi': '使用移动数据和Wi-Fi连接',
    'settings.visualEffects': '视觉效果',
    'settings.blurEffect': '毛玻璃效果',
    'settings.blurEffectDescription': '在全屏视频底部显示毛玻璃效果',
    // Dropdown
    'dropdown.allWorkTypes': '所有工作类型',
    'dropdown.allLocations': '所有地点',
    'dropdown.searchCity': '搜索城市...',
    // Common (additional)
    'common.saveChanges': '保存更改',
    'common.ok': '确定',
    'common.notice': '提示',
    // Job Details Page
    'job.location': '地点',
    'job.jobType': '工作类型',
    'job.remoteType': '远程类型',
    'job.salary': '薪资',
    'job.description': '职位描述',
    'job.requiredSkills': '技能要求',
    'job.experienceRequired': '经验要求',
    'job.aboutCompany': '公司介绍',
    'job.applyNow': '立即申请',
    'job.edit': '编辑',
    'job.editJobOffer': '编辑招聘信息',
    'job.workLocationType': '工作地点',
    'job.title': '职位名称',
    'job.details': '职位详情',
    'job.onlyCandidatesCanApply': '只有求职者可以申请职位',
    // My Skill
    'skill.chatMe': '联系我',
    'skill.skillType': '技能类型',
    'skill.skillDescription': '技能描述',
    'skill.workPreference': '工作意向',
    'skill.workExperience': '工作经历',
    'skill.viewProfile': '查看简历',
    'skill.mySkill': '我的技能',
    'skill.skillEditor': '技能编辑器',
    'skill.recordVideo': '录制视频',
    'skill.uploadVideo': '上传视频',
    'skill.skillTitle': '技能标题',
    'skill.skillCategory': '技能类别',
    'skill.skillLevel': '技能水平',
    'skill.tags': '标签',
    'skill.location': '位置',
    'skill.saveChanges': '保存更改',
    'skill.deleteConfirm': '确认删除',
    'skill.deleteConfirmMessage': '确定要删除此技能视频吗？此操作无法撤销。',
    'skill.editSkill': '编辑技能',
    'skill.newVideoSelected': '已选择新视频',
    // Filter - Favorites/Bookmarks
    'filter.favoritesOnly': '仅显示喜欢',
    'filter.bookmarksOnly': '仅显示收藏',
    // Salary Period Display
    'salary.perHour': '时薪',
    'salary.perWeek': '周薪',
    'salary.perMonth': '月薪',
    'salary.perYear': '年薪',
    // Countries
    'country.canada': '加拿大',
    'country.usa': '美国',
    // Cities - Canada
    'city.toronto': '多伦多',
    'city.montreal': '蒙特利尔',
    'city.vancouver': '温哥华',
    'city.calgary': '卡尔加里',
    'city.ottawa': '渥太华',
    'city.edmonton': '埃德蒙顿',
    'city.winnipeg': '温尼伯',
    'city.quebecCity': '魁北克城',
    'city.halifax': '哈利法克斯',
    'city.victoria': '维多利亚',
    // Cities - USA
    'city.newYork': '纽约',
    'city.sanFrancisco': '旧金山',
    'city.losAngeles': '洛杉矶',
    'city.chicago': '芝加哥',
    'city.boston': '波士顿',
    'city.seattle': '西雅图',
    'city.austin': '奥斯汀',
    'city.denver': '丹佛',
    'city.miami': '迈阿密',
    'city.atlanta': '亚特兰大',
    // Job Detail Tabs
    'jobDetail.jobOffer': '职位详情',
    'jobDetail.comments': '评论',
    // Search Placeholder
    'search.placeholder': '请输入查询关键词',
    // Auth Buttons
    'auth.loginButton': '登录',
    'auth.signUpButton': '注册',
    // Badge Labels
    'badge.candidate': '候选人',
    'badge.skills': '技能',
    // Work Location Types
    'workLocation.remote': '远程工作',
    'workLocation.hybrid': '混合办公',
    'workLocation.onsite': '现场办公',
    // Login Page
    'login.title': '登录',
    'login.emailPlaceholder': '电子邮箱',
    'login.passwordPlaceholder': '密码',
    'login.forgotPassword': '忘记密码？',
    'login.loginWithEmail': '邮箱登录',
    'login.loggingIn': '登录中...',
    'login.continueWithGoogle': '使用 Google 账号继续',
    'login.signingIn': '登录中...',
    'login.dontHaveAccount': '还没有账号？',
    'login.register': '注册',
    'login.welcomeTitle': '欢迎来到 JobUmi！',
    'login.welcomeSubtitle': '请选择您希望如何使用此应用：',
    'login.findJob': '找工作',
    'login.findJobDesc': '我正在寻找工作机会',
    'login.hireTalent': '招聘人才',
    'login.hireTalentDesc': '我正在为公司招聘',
    'login.cancel': '取消',
    // Register Page
    'register.title': '注册',
    'register.emailPlaceholder': '电子邮箱',
    'register.passwordPlaceholder': '密码 (需包含大写、小写字母和数字)',
    'register.selectRole': '选择您的身份',
    'register.recruiter': '招聘者',
    'register.candidate': '求职者',
    'register.createAccount': '创建账号',
    'register.creatingAccount': '创建中...',
    'register.signUpWithGoogle': '使用 Google 账号注册',
    'register.signingUp': '注册中...',
    'register.alreadyHaveAccount': '已有账号？',
    'register.login': '登录',
    // Password Complexity Error
    'auth.error.passwordMinLength': '密码至少需要6个字符',
    'auth.error.passwordComplexity': '密码必须包含至少一个大写字母、一个小写字母和一个数字',
  },
};

export function useTranslation() {
  const language = useLocaleStore((state) => state.language);

  const t = useMemo(
    () =>
      (key: TranslationKey): string => {
        const table = translations[language] ?? translations.en;
        return table[key] ?? translations.en[key] ?? key;
      },
    [language]
  );

  return { t, language };
}

