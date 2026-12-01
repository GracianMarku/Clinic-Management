using Clinic_Management.AI.Implementations;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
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
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using System.Text.Json.Serialization;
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
            builder.Services.Configure<AISettings>(builder.Configuration.GetSection("OpenAI"));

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
            builder.Services.AddScoped<IDocumentRepository, DocumentRepository>();
            builder.Services.AddScoped<IPatientAllergyRepository, PatientAllergyRepository>();
            builder.Services.AddScoped<IPatientRepository, PatientRepository>();
            builder.Services.AddScoped<IPrescriptionItemRepository, PrescriptionItemRepository>();
            builder.Services.AddScoped<IPrescriptionRepository, PrescriptionRepository>();
            builder.Services.AddScoped<IVisitRepository, VisitRepository>();
            builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
            builder.Services.AddScoped<IAppointmentService, AppointmentService>();
            builder.Services.AddScoped<IDocumentService,  DocumentService>();
            builder.Services.AddScoped<IPatientAllergyService, PatientAllergyService>();
            builder.Services.AddScoped<IPatientService, PatientService>();
            builder.Services.AddScoped<IPrescriptionItemService, PrescriptionItemService>();
            builder.Services.AddScoped<IPrescriptionService, PrescriptionService>();
            builder.Services.AddScoped<IVisitService,  VisitService>();
            builder.Services.AddScoped<IAIService, AIService>();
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


            app.MapControllers();

            return app;
        }
    }
}
