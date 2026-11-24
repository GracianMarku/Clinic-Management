using Clinic_Management.AI.Interfaces;
using Clinic_Management.Configurations;
using Microsoft.Extensions.Options;
using OpenAI.Responses;
#pragma warning disable OPENAI001

namespace Clinic_Management.AI.Implementations
{
    public class AIService : IAIService
    {
        private readonly ResponsesClient _client;
        private readonly string _model;

        public AIService(IOptions<AISettings> options)
        {
            var settings = options.Value;

            if (string.IsNullOrWhiteSpace(settings.ApiKey))
            {
                throw new InvalidOperationException( "OpenAI API key is not configured.");
            }

            if (string.IsNullOrWhiteSpace(settings.Model))
            {
                throw new InvalidOperationException("OpenAI model is not configured.");
            }

            _client = new ResponsesClient(settings.ApiKey);
            _model = settings.Model;
        }

        public async Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default)
        {
            var response = await _client.CreateResponseAsync(_model, prompt, cancellationToken: cancellationToken);

            return response.Value.GetOutputText();
        }
    }
}