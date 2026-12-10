using System.Globalization;
using System.Text.RegularExpressions;
using Clinic_Management.DTOs.AI;

namespace Clinic_Management.Services.Implementations;

// The recognizers only inspect temporal syntax. The caller masks matched names in a separate copy.
internal static class AppointmentCommandTime
{
    private static readonly Dictionary<string, int> Numbers = BuildNumbers();
    private static readonly Dictionary<string, int> Months = CalendarWords(
        "january|janar february|shkurt march|mars april|prill may|maj june|qershor july|korrik august|gusht september|shtator october|tetor november|nentor december|dhjetor|djetor");
    private static readonly Dictionary<string, int> Weekdays = CalendarWords(
        "monday|henen tuesday|marten wednesday|merkuren thursday|enjten friday|premten saturday|shtunen sunday|dielen");

    private static readonly string Number = $@"(?:\d{{1,2}}|{Alternatives(Numbers.Keys)})";
    private static readonly string Month = Alternatives(Months.Keys);
    private static readonly string Weekday = $"(?:{Alternatives(Weekdays.Keys)})";
    private const string NextWeek = @"(?:next week|jav(?:en|es|a) (?:se |e )?ardhshme|javen tjeter)";
    private static readonly Regex RelativeDate = Expression(
        $@"(?<past>(?:last|this past) {Weekday}|{Weekday} (?:e |te )?kaluar)|(?<after>the day after tomorrow|day after tomorrow|pas\s?neser)|(?<nextDay>next (?<weekday>{Weekday})|(?:te )?(?<weekday>{Weekday}) (?:e |te )?{NextWeek})|(?<nextWeek>{NextWeek})|(?<today>today|sot)|(?<tomorrow>tomorrow|neser)|(?<weekday>{Weekday})");

    private static readonly string Year = $@"(?<year>\d{{4}}|(?:two thousand(?: and)?|dy mije(?: e)?)(?: {Number})?|(?:twenty|nineteen) {Number})";
    private static readonly Regex CalendarDate = Expression(
        $@"(?<year>\d{{4}})-(?<month>\d{{1,2}})-(?<day>\d{{1,2}})(?![./-]\d)|" +
        $@"(?<!\d[./-])(?<day>\d{{1,2}})(?<separator>[./-])(?<month>\d{{1,2}})(?:\k<separator>{Year})?(?![./-]\d)|" +
        $@"(?:(?<day>{Number})(?:st|nd|rd|th)? (?:of )?(?<month>{Month})|(?<month>{Month}) (?<day>{Number})(?:st|nd|rd|th)?)(?:,? (?:vitit |viti |te vitit |of |in (?:the year )?)?{Year})?(?!,? (?:\d{{2,}}(?![\d:])|(?:viti|vitit|te vitit)\b))");
    private static readonly Regex DateRangeConnector = new(@"^\s*(?:to|through|until|deri(?: ne| me)?|–|—|-)\s*$");

    private static readonly Regex Duration = Expression(
        $@"(?<half>(?:half an? hour|gjysme or[ea]))|" +
        $@"(?<amount>{Number}|an?|nje|ni)\s*-?\s*(?:(?<hours>hours?|or[ea])(?: (?:and a half|e gjysme))?|minut(?:es?|a(?:sh)?|e))");

    private const string Period = @"in the morning|in the afternoon|paradite|pasdite|mbasdite|masdite|morning|afternoon|a\.?m\.?|p\.?m\.?";
    private const string ClockConnector = @"(?:until|through|to|till|deri(?:\s+(?:ne|me))?|[–—-])";
    private const string ClockLabel = @"(?:at\s+|(?:ne\s+)?or(?:a|en)\s+)";
    private static readonly string Clock = $@"(?:\d{{1,2}}:\d{{2}}(?::\d{{2}})?|(?:half past|quarter past|quarter to) {Number}|{Number}(?: pa (?:nje |ni )?cerek| e (?:gjysme|(?:nje |ni )?cerek|{Number}))?)";
    private static readonly Regex Range = Expression(
        $@"(?:(?:from|nga|prej)\s+)?{ClockLabel}?(?<start>{Clock})(?:\s*(?<startPeriod>{Period}))?\s*{ClockConnector}\s*{ClockLabel}?(?<end>{Clock})(?:\s*(?<endPeriod>{Period}))?");
    private static readonly Regex SingleClock = Expression(
        $@"(?:{ClockLabel}(?<start>{Clock})(?:\s*(?<startPeriod>{Period}))?|(?<start>\d{{1,2}}:\d{{2}}(?::\d{{2}})?)(?:\s*(?<startPeriod>{Period}))?|(?<start>{Clock})\s*(?<startPeriod>{Period}))");
    private static readonly Regex StandalonePeriod = Expression(@"in the morning|in the afternoon|paradite|pasdite|mbasdite|masdite|morning|afternoon");
    private static readonly Regex AmbiguousConnector = Expression(@"or|ose|apo|rather than|instead of|not|jo");
    private static readonly Regex UnresolvedTemporal = Expression(
        $@"(?:at|or(?:a|en))\s+{Number}|[0-9]+:+[0-9]+|[0-9]{{4}}|year|viti|vitit|thousand|mije|hours?|or[ea]|minut(?:es?|a(?:sh)?|e)|weeks?|jave|evening|mbremje|midnight|mesnate|noon|mesdite");
    private static readonly Regex ClockQualifier = new(
        @"\b(?:(?<before>before|by|until|para|deri ne)|(?<after>after|pas|from|nga|prej)|(?<approximate>around|about|rreth))\s*$");
    private static readonly Regex DurationOffset = new(@"(?:\b(?:in|after|pas)|[-−])\s*$");
    private static readonly Regex ClockParts = new(@"^(?:(?<fraction>half past|quarter past|quarter to) )?(?<hour>.+?)(?:(?<offset> pa | e )(?<minute>.+))?$");

    internal static bool TryValidateDates(string text, AppointmentCommandIntentDto intent, DateOnly today,
        out DateOnly from, out DateOnly to, out string remaining)
    {
        from = to = default;
        var calendar = CalendarDate.Matches(text);
        remaining = Mask(text, calendar);
        var relative = RelativeDate.Matches(remaining);
        remaining = Mask(remaining, relative);

        if (calendar.Count == 0 && relative.Count == 1)
        {
            var match = relative[0];
            if (match.Groups["past"].Success)
                return false;
            var weekday = match.Groups["weekday"].Success ? (DayOfWeek?)(Weekdays[match.Groups["weekday"].Value] % 7) : null;
            var reference = match.Groups["after"].Success ? AppointmentDateReference.DayAfterTomorrow
                : match.Groups["today"].Success ? AppointmentDateReference.Today
                : match.Groups["tomorrow"].Success ? AppointmentDateReference.Tomorrow
                : match.Groups["nextWeek"].Success ? AppointmentDateReference.NextWeek
                : match.Groups["nextDay"].Success ? AppointmentDateReference.NextWeekday
                : AppointmentDateReference.UpcomingWeekday;
            if (intent.RelativeDate != reference || intent.Weekday != weekday ||
                intent.FromDate != null || intent.ToDate != null || intent.FromMonthDay != null || intent.ToMonthDay != null)
                return false;

            var daysUntilMonday = 7 - (((int)today.DayOfWeek + 6) % 7);
            var offset = reference switch
            {
                AppointmentDateReference.Tomorrow => 1,
                AppointmentDateReference.DayAfterTomorrow => 2,
                AppointmentDateReference.NextWeek => daysUntilMonday,
                AppointmentDateReference.UpcomingWeekday => ((int)weekday!.Value - (int)today.DayOfWeek + 7) % 7,
                AppointmentDateReference.NextWeekday => daysUntilMonday + ((int)weekday!.Value + 6) % 7,
                _ => 0
            };
            var endOffset = reference == AppointmentDateReference.NextWeek ? offset + 6 : offset;
            if (DateOnly.MaxValue.DayNumber - today.DayNumber < endOffset)
                return false;
            from = today.AddDays(offset);
            to = today.AddDays(endOffset);
            return true;
        }

        if (relative.Count != 0 || calendar.Count is < 1 or > 2 || intent.RelativeDate != null || intent.Weekday != null)
            return false;
        if (calendar.Count == 2 && !DateRangeConnector.IsMatch(text[(calendar[0].Index + calendar[0].Length)..calendar[1].Index]))
            return false;

        return TryCalendarDate(calendar[0], intent.FromDate, intent.FromMonthDay, today, out from) &&
            TryCalendarDate(calendar[^1], intent.ToDate, intent.ToMonthDay, today, out to) && from <= to;
    }

    private static bool TryCalendarDate(Match match, DateOnly? explicitDate, string? monthDay, DateOnly earliest, out DateOnly date)
    {
        date = default;
        var day = Value(match.Groups["day"].Value);
        var monthText = match.Groups["month"].Value;
        var month = Months.TryGetValue(monthText, out var namedMonth) ? namedMonth : Value(monthText);
        // A slash or a non-ISO dash date with two possible month/day orders needs clarification.
        if (match.Groups["separator"].Value is "/" or "-" && day <= 12 && month <= 12 && day != month)
            return false;
        if (match.Groups["separator"].Value == "/" && month > 12 && day <= 12)
            (day, month) = (month, day);
        if (month is < 1 or > 12 || day < 1 || day > DateTime.DaysInMonth(2000, month))
            return false;

        if (match.Groups["year"].Success)
        {
            var yearText = match.Groups["year"].Value;
            var year = int.TryParse(yearText, CultureInfo.InvariantCulture, out var numericYear) ? numericYear
                : (yearText.StartsWith("nineteen ") ? 1900 : 2000) +
                    Value(Regex.Replace(yearText, @"^(?:two thousand(?: and)?|dy mije(?: e)?|twenty|nineteen)\s*", ""));
            if (year < 1 || day > DateTime.DaysInMonth(year, month))
                return false;
            date = new(year, month, day);
            return monthDay == null && explicitDate == date;
        }

        if (explicitDate != null || monthDay != FormattableString.Invariant($"{month:00}-{day:00}"))
            return false;
        for (var year = earliest.Year; year <= 9999; year++)
        {
            if (day > DateTime.DaysInMonth(year, month))
                continue;
            var occurrence = new DateOnly(year, month, day);
            if (occurrence < earliest)
                continue;
            date = occurrence;
            return true;
        }
        return false;
    }

    internal static bool ValidateClockAndDuration(string text, AppointmentCommandIntentDto intent)
    {
        if (AmbiguousConnector.IsMatch(text))
            return false;

        var durations = Duration.Matches(text);
        if (durations.Count > 1 || (durations.Count == 0 ? null : ReadDuration(durations[0])) != intent.DurationMinutes)
            return false;
        if (durations.Count == 1 && DurationOffset.IsMatch(text[..durations[0].Index]))
            return false;
        text = Mask(text, durations);

        var ranges = Range.Matches(text);
        var singles = SingleClock.Matches(Mask(text, ranges));
        if (ranges.Count + singles.Count > 1)
            return false;

        TimeOnly? start = null;
        TimeOnly? end = null;
        var clock = ranges.Count == 1 ? ranges[0] : singles.Count == 1 ? singles[0] : null;
        var periods = StandalonePeriod.Matches(clock == null ? text : Mask(text, [clock]));
        if (periods.Count > 1)
            return false;
        var period = periods.Count == 1 ? ToPeriod(periods[0].Value) : null;
        if (clock != null)
        {
            var startPeriod = ToPeriod(clock.Groups["startPeriod"].Value) ?? period;
            var endPeriod = ToPeriod(clock.Groups["endPeriod"].Value) ?? period;
            if (period != null && (startPeriod != period || endPeriod != period))
                return false;
            start = ReadClock(clock.Groups["start"].Value, startPeriod, endPeriod);
            if (start == null)
                return false;
            if (ranges.Count == 1)
            {
                end = ReadClock(clock.Groups["end"].Value, endPeriod, startPeriod);
                if (end == null)
                    return false;
            }
            else
            {
                var qualifier = ClockQualifier.Match(text[..clock.Index]);
                if (qualifier.Groups["approximate"].Success ||
                    (qualifier.Success && intent.Action == AppointmentCommandAction.CreateAppointment))
                    return false;
                if (qualifier.Groups["before"].Success)
                    (start, end) = (null, start);
            }
            text = Mask(text, [clock]);
        }

        return !UnresolvedTemporal.IsMatch(text) && (clock == null ? period : null) == intent.DayPeriod &&
            start == intent.StartTime && end == intent.EndTime;
    }

    private static int ReadDuration(Match match)
    {
        if (match.Groups["half"].Success)
            return 30;
        var count = Value(match.Groups["amount"].Value);
        return match.Groups["hours"].Success ? count * 60 + (match.Value.EndsWith("half") || match.Value.EndsWith("gjysme") ? 30 : 0) : count;
    }

    private static TimeOnly? ReadClock(string value, AppointmentDayPeriod? period, AppointmentDayPeriod? sharedPeriod)
    {
        var colon = value.Contains(':');
        var parts = ClockParts.Match(value);
        var hourText = Numbers.ContainsKey(value) ? value : parts.Groups["hour"].Value;
        var hour = Value(hourText.Split(':')[0]);
        var minute = 0;
        var second = 0;
        if (colon)
        {
            var digits = value.Split(':');
            minute = Value(digits[1]);
            second = digits.Length == 3 ? Value(digits[2]) : 0;
        }
        else if (hourText != value && parts.Groups["minute"].Success)
        {
            var spokenMinute = parts.Groups["minute"].Value;
            minute = spokenMinute switch
            {
                "gjysme" => 30,
                "cerek" or "nje cerek" or "ni cerek" => 15,
                _ => Value(spokenMinute)
            };
            if (parts.Groups["offset"].Value == " pa ")
                minute = -minute;
        }
        else
            minute = parts.Groups["fraction"].Value switch { "half past" => 30, "quarter past" => 15, "quarter to" => -15, _ => 0 };

        var meridiem = period ?? (hour is >= 1 and <= 12 && (!colon || hourText[0] != '0') ? sharedPeriod : null);
        if (hour > 23 || minute is < -15 or > 59 || second > 59 ||
            (!colon && meridiem == null && hour is >= 1 and <= 12))
            return null;
        if (meridiem != null)
        {
            if (hour is >= 1 and <= 12)
                hour = hour % 12 + (meridiem == AppointmentDayPeriod.Afternoon ? 12 : 0);
            else if ((hour >= 12) != (meridiem == AppointmentDayPeriod.Afternoon))
                return null;
        }
        var minutes = hour * 60 + minute;
        return minutes < 0 ? null : new TimeOnly(minutes / 60, minutes % 60, second);
    }

    private static AppointmentDayPeriod? ToPeriod(string value) => value switch
    {
        "" => null,
        "in the morning" or "morning" or "paradite" or "am" or "a.m" or "a.m." => AppointmentDayPeriod.Morning,
        _ => AppointmentDayPeriod.Afternoon
    };

    internal static string Mask(string text, IEnumerable<Match> matches)
    {
        var masked = text.ToCharArray();
        foreach (var match in matches)
            Array.Fill(masked, ' ', match.Index, match.Length);
        return new string(masked);
    }

    private static Regex Expression(string pattern) => new($@"(?<![\p{{L}}\p{{N}}:])(?:{pattern})(?![\p{{L}}\p{{N}}:])",
        RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(250));

    private static string Alternatives(IEnumerable<string> values) =>
        string.Join('|', values.OrderByDescending(value => value.Length).Select(Regex.Escape));

    private static Dictionary<string, int> CalendarWords(string aliases) =>
        aliases.Split(' ').SelectMany((entry, index) => entry.Split('|').Select(word => (word, value: index + 1)))
            .ToDictionary(entry => entry.word, entry => entry.value);

    private static int Value(string text) =>
        int.TryParse(text, CultureInfo.InvariantCulture, out var value) ? value : Numbers.GetValueOrDefault(text);

    private static Dictionary<string, int> BuildNumbers()
    {
        var numbers = new Dictionary<string, int>(StringComparer.Ordinal);
        var english = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".Split();
        var ordinals = "zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth".Split();
        var albanian = "zero nje dy tre kater pese gjashte shtate tete nente dhjete njembedhjete dymbedhjete trembedhjete katermbedhjete pesembedhjete gjashtembedhjete shtatembedhjete tetembedhjete nentembedhjete".Split();
        for (var i = 0; i < english.Length; i++)
        {
            numbers[english[i]] = numbers[ordinals[i]] = numbers[albanian[i]] = i;
        }
        numbers["a"] = numbers["an"] = numbers["ni"] = 1;
        numbers["tri"] = 3;
        numbers["katermdhjete"] = 14;
        numbers["pesemdhjete"] = 15;
        var tensEnglish = "twenty thirty forty fifty sixty seventy eighty ninety".Split();
        var tensAlbanian = "njezet tridhjete dyzet pesedhjete gjashtedhjete shtatedhjete tetedhjete nentedhjete".Split();
        for (var tens = 0; tens < tensEnglish.Length; tens++)
        {
            var value = (tens + 2) * 10;
            numbers[tensEnglish[tens]] = numbers[tensEnglish[tens][..^1] + "ieth"] = numbers[tensAlbanian[tens]] = value;
            for (var unit = 1; unit < 10; unit++)
            {
                numbers[$"{tensAlbanian[tens]} e {albanian[unit]}"] = value + unit;
                foreach (var separator in new[] { " ", "-" })
                {
                    numbers[$"{tensEnglish[tens]}{separator}{english[unit]}"] = value + unit;
                    numbers[$"{tensEnglish[tens]}{separator}{ordinals[unit]}"] = value + unit;
                }
            }
        }
        return numbers;
    }
}
