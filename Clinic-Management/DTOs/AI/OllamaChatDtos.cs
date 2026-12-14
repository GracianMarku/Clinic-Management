using System.Text.Json;
using System.Text.Json.Serialization;

namespace Clinic_Management.DTOs.AI;

public sealed record OllamaChatOptions(JsonElement? ResponseSchema);

internal sealed class OllamaChatRequestDto
{
    public required string Model { get; init; }
    public required IReadOnlyList<OllamaChatMessageDto> Messages { get; init; }
    public required OllamaGenerationOptionsDto Options { get; init; }
    public bool Stream { get; init; }
    public bool Think { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public JsonElement? Format { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public bool? Truncate { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public bool? Shift { get; init; }
}

internal sealed class OllamaChatMessageDto
{
    public string? Role { get; init; }
    public string? Content { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IReadOnlyList<string>? Images { get; init; }
}

internal sealed class OllamaGenerationOptionsDto
{
    public double Temperature { get; init; }

    [JsonPropertyName("num_ctx")]
    public int ContextLength { get; init; }

    [JsonPropertyName("num_predict")]
    public int MaxOutputTokens { get; init; }
}

internal sealed class OllamaChatResponseDto
{
    public OllamaChatMessageDto? Message { get; init; }
    public bool Done { get; init; }

    [JsonPropertyName("done_reason")]
    public string? DoneReason { get; init; }
}
