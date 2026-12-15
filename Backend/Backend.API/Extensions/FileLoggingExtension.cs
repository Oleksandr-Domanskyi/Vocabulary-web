using Serilog;
using Serilog.Events;
using Serilog.Filters;

namespace Backend.API.Extensions;

public static class FileLoggingExtension
{
    private const string PathKey = "Logs:Path";
    private const string DefaultPath = "logs";
    private const string FileName = "backend-.log";
    private const string LetterBody = "Body";
    private const int DaysKept = 14;
    private const long MaxFileBytes = 50 * 1024 * 1024;

    private const string Template =
        "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {SourceContext} {RequestPath} {RequestId}{NewLine}    {Message:lj}{NewLine}{Exception}";

    public static void AddFileLogging(this WebApplicationBuilder builder)
    {
        var folder = Path.Combine(builder.Environment.ContentRootPath, builder.Configuration[PathKey] ?? DefaultPath);

        var logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
            .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
            .MinimumLevel.Override("System.Net.Http", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            .Filter.ByExcluding(Matching.WithProperty(LetterBody))
            .WriteTo.File(
                Path.Combine(folder, FileName),
                outputTemplate: Template,
                rollingInterval: RollingInterval.Day,
                rollOnFileSizeLimit: true,
                fileSizeLimitBytes: MaxFileBytes,
                retainedFileCountLimit: DaysKept,
                shared: true)
            .CreateLogger();

        builder.Logging.AddSerilog(logger, dispose: true);

        AppDomain.CurrentDomain.UnhandledException += (_, error) =>
            logger.Fatal(error.ExceptionObject as Exception, "The backend stopped because of an error.");
    }
}
