using Clinic_Management.AI.Interfaces;
using Clinic_Management.Configurations;
using Microsoft.Extensions.Options;
using OpenAI.Responses;
#pragma warning disable OPENAI001

namespace Clinic_Management.AI.Implementations
{
    public class AIService : IAIService
    {
        private readonly AISettings _settings;

        public AIService(IOptions<AISettings> options)
        {
            _settings = options.Value;
        }

        public async Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default)
        {
            var settings = _settings;

            if (string.IsNullOrWhiteSpace(settings.ApiKey))
            {
                throw new InvalidOperationException( "OpenAI API key is not configured.");
            }

            if (string.IsNullOrWhiteSpace(settings.Model))
            {
                throw new InvalidOperationException("OpenAI model is not configured.");
            }

            var client = new ResponsesClient(settings.ApiKey);
            var response = await client.CreateResponseAsync(settings.Model, prompt, cancellationToken: cancellationToken);

            return response.Value.GetOutputText();
        }
    }
}