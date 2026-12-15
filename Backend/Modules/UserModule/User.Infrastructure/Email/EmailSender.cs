using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using User.Infrastructure.Options;

namespace User.Infrastructure.Email;

public sealed class EmailSender(
    IOptions<SmtpOptions> options,
    IHostEnvironment environment,
    ILogger<EmailSender> logger)
{
    public async Task SendAsync(string to, string subject, string body, CancellationToken cancellationToken)
    {
        var smtp = options.Value;

        if (!smtp.IsConfigured)
        {
            if (environment.IsDevelopment())
                logger.LogWarning("Smtp is not configured. The email to {To} was not sent:\n{Subject}\n{Body}", to, subject, body);
            else
                logger.LogError("Smtp is not configured. An email was not sent.");

            return;
        }

        using var message = new MailMessage(smtp.From, to, subject, body);
        using var client = new SmtpClient(smtp.Host, smtp.Port)
        {
            EnableSsl = smtp.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        if (!string.IsNullOrEmpty(smtp.UserName))
            client.Credentials = new NetworkCredential(smtp.UserName, smtp.Password);

        await client.SendMailAsync(message, cancellationToken);
    }
}
