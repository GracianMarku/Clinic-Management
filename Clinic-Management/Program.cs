using Clinic_Management.AI.Implementations;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.Controllers;
using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Middlewares;
using Clinic_Management.Repositories.Implementations;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Implementations;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Storage.Implementations;
using Clinic_Management.Storage.Interfaces;
using Clinic_Management.Validators.Patient;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Globalization;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using System.Threading.Tasks;

namespace Clinic_Management
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var app = BuildApplication(args);
            using (var scope = app.Services.CreateScope())
            {
                var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
                await IdentitySeeder.SeedRolesAsync(roleManager);
            }
            await app.RunAsync();
        }

        internal static WebApplication BuildApplication(string[] args, Action<IServiceCollection>? configure = null)
        {
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions
            {
                Args = args,
                ApplicationName = typeof(Program).Assembly.GetName().Name
            });

            // Add services to the container.
            builder.Services.AddDbContext<ClinicDbContext>(options =>
               options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

            builder.Services.AddIdentity<AppUser, IdentityRole>(options =>
            {
                options.Password.RequiredLength = 6;
                options.Password.RequireDigit = true;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
            })
                .AddEntityFrameworkStores<ClinicDbContext>()
                .AddDefaultTokenProviders();

            builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("JwtSettings"));
            builder.Services.AddOptions<AISettings>()
                .BindConfiguration("OpenAI")
                .Validate(settings => settings.MaxTranscriptionUploadBytes is > 0 and <= AISettings.MaxProviderAudioBytes,
                    "OpenAI:MaxTranscriptionUploadBytes must be between 1 and 25000000.")
                .ValidateOnStart();
            builder.Services.AddOptions<OllamaSettings>()
                .BindConfiguration(OllamaSettings.SectionName)
                .Validate(settings => settings.HasValidBaseUrl(),
                    "Ollama:BaseUrl must be an absolute HTTPS URL or a loopback HTTP URL, without credentials, query or fragment.")
                .Validate(settings => !string.IsNullOrWhiteSpace(settings.Model) && !settings.Model.Any(char.IsWhiteSpace),
                    "Ollama:Model must be set and cannot contain whitespace.")
                .Validate(settings => settings.TimeoutSeconds is > 0 and <= int.MaxValue / 1000,
                    "Ollama:TimeoutSeconds must be a positive number of seconds within the supported timeout range.")
                .Validate(settings => double.IsFinite(settings.Temperature) && settings.Temperature >= 0,
                    "Ollama:Temperature must be finite and non-negative.")
                .Validate(settings => settings.MaxOutputTokens > 0 && settings.ContextLength > settings.MaxOutputTokens,
                    "Ollama:ContextLength must exceed the positive Ollama:MaxOutputTokens budget.")
                .ValidateOnStart();
            builder.Services.AddOptions<MedicalAISettings>()
                .BindConfiguration(MedicalAISettings.SectionName)
                .Validate(settings => settings.MaxImages > 0 && settings.MaxBase64ImageBytes > 0,
                    "MedicalAI image count and payload limits must be positive.")
                .ValidateOnStart();
            builder.Services.AddOptions<MedicalDocumentProcessingSettings>()
                .BindConfiguration(MedicalDocumentProcessingSettings.SectionName)
                .Validate(settings => settings.MaxInputBytes > 0 && settings.MaxInputBytes <= Array.MaxLength,
                    "MedicalDocumentProcessing:MaxInputBytes must be positive and fit in a memory buffer.")
                .Validate(settings => settings.MaxPdfPages > 0 && settings.MaxImageDimension > 0 &&
                    settings.MaxDecodedImagePixels is > 0 and <= int.MaxValue / 4 &&
                    settings.MaxExtractedTextCharacters > 0 && settings.MaxEncodedImageBytes > 0,
                    "MedicalDocumentProcessing limits must be positive and decoded pixels must fit in a 32-bit bitmap buffer.")
                .Validate(settings => settings.TimeoutSeconds is > 0 and <= int.MaxValue / 1000,
                    "MedicalDocumentProcessing:TimeoutSeconds must be a positive number of seconds within the supported range.")
                .ValidateOnStart();
            builder.Services.AddOptions<AppointmentAvailabilitySettings>()
                .BindConfiguration(AppointmentAvailabilitySettings.SectionName)
                .Validate(settings => settings.WorkingDays.Length > 0 &&
                    settings.WorkingDays.All(day => Enum.IsDefined(day)) &&
                    settings.WorkingDays.Distinct().Count() == settings.WorkingDays.Length,
                    "AppointmentAvailability requires valid, distinct working days.")
                .Validate(settings => settings.StartTime < settings.EndTime,
                    "AppointmentAvailability requires a start time before the end time.")
                .Validate(settings => settings.DefaultDurationMinutes > 0 &&
                    settings.DefaultDurationMinutes <= settings.WorkingDuration.TotalMinutes,
                    "AppointmentAvailability default duration must be positive and fit within working hours.")
                .Validate(settings => settings.SlotCadenceMinutes > 0 &&
                    settings.SlotCadenceMinutes <= settings.WorkingDuration.TotalMinutes,
                    "AppointmentAvailability slot cadence must be positive and fit within working hours.")
                .Validate(settings => settings.MaxSearchDays > 0,
                    "AppointmentAvailability maximum search range must be positive.")
                .Validate(settings => settings.ResolveTimeZone() != null,
                    "AppointmentAvailability requires a time zone supported by this system.")
                .ValidateOnStart();
            builder.Services.AddSingleton(TimeProvider.System);

            var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>();


            builder.Services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,

                    ValidIssuer = jwtSettings!.Issuer,
                    ValidAudience = jwtSettings.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(jwtSettings.Key))
                };
                options.Events = new JwtBearerEvents { OnTokenValidated = CurrentAccount.ValidateTokenAsync };
            });

            builder.Services.AddAuthorization(options =>
            {
                var authenticatedJwt = new AuthorizationPolicyBuilder(JwtBearerDefaults.AuthenticationScheme)
                    .RequireAuthenticatedUser()
                    .Build();

                options.FallbackPolicy = authenticatedJwt;
                options.AddPolicy(AuthorizationPolicies.AdminOnly, policy => policy
                    .Combine(authenticatedJwt)
                    .RequireRole(nameof(UserRole.Admin)));
                options.AddPolicy(AuthorizationPolicies.Staff, policy => policy
                    .Combine(authenticatedJwt)
                    .RequireRole(nameof(UserRole.Admin), nameof(UserRole.Doctor), nameof(UserRole.Receptionist)));
                options.AddPolicy(AuthorizationPolicies.ClinicalStaff, policy => policy.Combine(authenticatedJwt)
                    .RequireRole(nameof(UserRole.Admin), nameof(UserRole.Doctor)));
                options.AddPolicy(AuthorizationPolicies.FrontDesk, policy => policy.Combine(authenticatedJwt)
                    .RequireRole(nameof(UserRole.Admin), nameof(UserRole.Receptionist)));
                options.AddPolicy(AuthorizationPolicies.PatientPortal, policy => policy.Combine(authenticatedJwt)
                    .RequireRole(nameof(UserRole.Patient)));
            });

            builder.Services.AddHttpContextAccessor();
            builder.Services.AddScoped<ClinicalAccess>();

            builder.Services.AddScoped<IAuthService, AuthService>();

            builder.Services.AddControllers()
                 .AddJsonOptions(options =>
                 {
                     options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
                 });

            builder.Services.AddFluentValidationAutoValidation();
            builder.Services.AddValidatorsFromAssemblyContaining<CreatePatientDtoValidator>();

            builder.Services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
                options.AddPolicy(AppointmentRequestController.SubmissionRateLimit, context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        context.Connection.RemoteIpAddress?.MapToIPv6().ToString() ?? "unknown",
                        _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 10,
                            Window = TimeSpan.FromMinutes(1),
                            QueueLimit = 0
                        }));
                options.OnRejected = (context, ct) =>
                {
                    if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                        context.HttpContext.Response.Headers.RetryAfter =
                            Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                    return new ValueTask(context.HttpContext.Response.WriteAsJsonAsync(new
                    {
                        statusCode = StatusCodes.Status429TooManyRequests,
                        message = "Too many appointment requests. Please try again later."
                    }, ct));
                };
            });

            // Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
            builder.Services.AddEndpointsApiExplorer();

            builder.Services.AddSwaggerGen(options =>
            {
                options.SwaggerDoc("v1", new OpenApiInfo
                {
                    Title = "Clinic Management API",
                    Version = "v1"
                });

                options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Description = "Vendos vetem token-in JWT."
                });

                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                         Array.Empty<string>()
                     }
                });
            });

            builder.Services.AddAutoMapper(typeof(Program));

            builder.Services.AddScoped<IAppointmentRepository, AppointmentRepository>();
            builder.Services.AddScoped<IAppointmentRequestRepository, AppointmentRequestRepository>();
            builder.Services.AddScoped<IDocumentRepository, DocumentRepository>();
            builder.Services.AddScoped<IPatientAllergyRepository, PatientAllergyRepository>();
            builder.Services.AddScoped<IPatientRepository, PatientRepository>();
            builder.Services.AddScoped<IPrescriptionItemRepository, PrescriptionItemRepository>();
            builder.Services.AddScoped<IPrescriptionRepository, PrescriptionRepository>();
            builder.Services.AddScoped<IVisitRepository, VisitRepository>();
            builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
            builder.Services.AddScoped<AppointmentService>();
            builder.Services.AddScoped<IAppointmentService>(services => services.GetRequiredService<AppointmentService>());
            builder.Services.AddScoped<IAppointmentRequestService, AppointmentRequestService>();
            builder.Services.AddScoped<IDocumentService,  DocumentService>();
            builder.Services.AddScoped<IMedicalDocumentProcessor, MedicalDocumentProcessor>();
            builder.Services.AddScoped<IMedicalAIService, MedicalAIService>();
            builder.Services.AddScoped<IPatientAllergyService, PatientAllergyService>();
            builder.Services.AddScoped<IPatientService, PatientService>();
            builder.Services.AddScoped<IPrescriptionItemService, PrescriptionItemService>();
            builder.Services.AddScoped<IPrescriptionService, PrescriptionService>();
            builder.Services.AddScoped<IVisitService,  VisitService>();
            builder.Services.AddHttpClient(AIService.TranscriptionClientName).RemoveAllLoggers();
            builder.Services.AddHttpClient<IOllamaService, OllamaService>((services, client) =>
            {
                var settings = services.GetRequiredService<IOptions<OllamaSettings>>().Value;
                client.BaseAddress = new Uri(settings.BaseUrl.Trim().TrimEnd('/') + "/");
                client.Timeout = Timeout.InfiniteTimeSpan;
            })
                .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
                .RemoveAllLoggers();
            builder.Services.AddScoped<IAIService, AIService>();
            builder.Services.AddScoped<IAIAppointmentService, AIAppointmentService>();
            builder.Services.AddScoped<IPatientHistoryService, PatientHistoryService>();
            builder.Services.AddScoped<IUserService, UserService>();
            builder.Services.AddScoped<IFileStorageService, LocalFileStorageService>();

            builder.Services.AddCors(opstions =>
            {
                opstions.AddPolicy("ReactFrontend", policy =>
                {
                    policy.WithOrigins("http://localhost:5173",
                       "https://clinic-frontend-dev.greensky-0d2fc886.polandcentral.azurecontainerapps.io")
                       .AllowAnyHeader()
                       .AllowAnyMethod();
                });
            });
                
            configure?.Invoke(builder.Services);
            var app = builder.Build();

            app.UseMiddleware<ExceptionMiddleware>();

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();

                app.MapPost("/api/ai/test", async (IAIService aiService, CancellationToken cancellationToken) =>
                {
                    var response = await aiService.GenerateResponseAsync("Explain what a REST API is in two sentences.", cancellationToken);

                    return Results.Ok(new { response });
                }).RequireAuthorization(AuthorizationPolicies.AdminOnly);
            }

            app.UseHttpsRedirection();

            app.UseCors("ReactFrontend");

            app.UseAuthentication();
            app.UseAuthorization();
            app.UseRateLimiter();


            app.MapControllers();

            return app;
        }
    }
}
