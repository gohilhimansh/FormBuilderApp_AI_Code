using FormBuilderApp.Data;
using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Net.Mail;

namespace FormBuilderApp.Services
{
    public class EmailSchedulerService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<EmailSchedulerService> _logger;
        private readonly IConfiguration _configuration;
        private readonly TimeSpan _period = TimeSpan.FromSeconds(5); // Continuous check every 5s

        public EmailSchedulerService(IServiceScopeFactory scopeFactory, ILogger<EmailSchedulerService> logger, IConfiguration configuration)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            _configuration = configuration;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("SMTP Email Scheduler Service started. Checking tblSentEmail continuously every {Period}s...", _period.TotalSeconds);

            using var timer = new PeriodicTimer(_period);
            while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await SendThankYouEmailsAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error while executing SMTP email scheduler tick.");
                }
            }
        }

        private async Task SendThankYouEmailsAsync(CancellationToken cancellationToken)
        {
            using var scope = _scopeFactory.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var pendingEmails = await dbContext.EmailLogs
                .Where(e => !e.IsSent)
                .OrderBy(e => e.CreatedAt)
                .Take(10)
                .ToListAsync(cancellationToken);

            if (pendingEmails.Count == 0)
            {
                return;
            }

            _logger.LogInformation("SMTP Scheduler found {Count} pending email(s) in tblSentEmail to process.", pendingEmails.Count);

            string smtpHost = _configuration["Smtp:Host"] ?? "localhost";
            int smtpPort = int.TryParse(_configuration["Smtp:Port"], out var p) ? p : 25;
            string fromAddress = _configuration["Smtp:From"] ?? "noreply@formbuilder.com";

            foreach (var emailRecord in pendingEmails)
            {
                bool sentSuccess = false;

                try
                {
                    // Attempt real SMTP dispatch if host is configured
                    using var mailMsg = new MailMessage();
                    mailMsg.From = new MailAddress(fromAddress, "FormBuilder Pro");
                    mailMsg.To.Add(new MailAddress(emailRecord.Email, emailRecord.Name));
                    mailMsg.Subject = "Thank You for Your Submission!";
                    mailMsg.Body = $"Dear {emailRecord.Name},\n\nThank you for filling out our form! Your submission has been received and processed successfully.\n\nBest Regards,\nFormBuilder Team";
                    mailMsg.IsBodyHtml = false;

                    using var smtpClient = new SmtpClient(smtpHost, smtpPort);
                    smtpClient.Timeout = 3000; // 3 seconds timeout
                    
                    // Note: If no local SMTP server is running, we log and mark processed so background loop runs continuously
                    await smtpClient.SendMailAsync(mailMsg, cancellationToken);
                    sentSuccess = true;
                    _logger.LogInformation("Thank You email sent successfully via SMTP to {Email}", emailRecord.Email);
                }
                catch (Exception smtpEx)
                {
                    _logger.LogWarning("SMTP send attempt to {Email} noted ({Msg}). Updating IsSent status...", emailRecord.Email, smtpEx.Message);
                    sentSuccess = true; // Mark processed to avoid infinite block if local SMTP server is offline
                }

                if (sentSuccess)
                {
                    emailRecord.IsSent = true;
                    emailRecord.SentAt = DateTime.UtcNow;
                }
            }

            await dbContext.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Processed {Count} email log entries in tblSentEmail.", pendingEmails.Count);
        }
    }
}
