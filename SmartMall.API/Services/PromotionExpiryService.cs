using Microsoft.EntityFrameworkCore;
using SmartMall.API.Data;

namespace SmartMall.API.Services
{
    public class PromotionExpiryService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<PromotionExpiryService> _logger;

        public PromotionExpiryService(
            IServiceScopeFactory scopeFactory,
            ILogger<PromotionExpiryService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "Promotion Expiry Service started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ExpirePromotionsAsync(stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error occurred while checking expired promotions.");
                }

                try
                {
                    await Task.Delay(
                        TimeSpan.FromMinutes(1),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
            }

            _logger.LogInformation(
                "Promotion Expiry Service stopped.");
        }

        private async Task ExpirePromotionsAsync(
            CancellationToken cancellationToken)
        {
            using var scope = _scopeFactory.CreateScope();

            var context = scope.ServiceProvider
                .GetRequiredService<AppDbContext>();

            var now = DateTime.UtcNow;

            var expiredPromotions = await context.Promotions
                .Where(p =>
                    !p.IsDeleted &&
                    p.ValidUntil.HasValue &&
                    p.ValidUntil.Value <= now)
                .ToListAsync(cancellationToken);

            if (!expiredPromotions.Any())
            {
                return;
            }

            foreach (var promotion in expiredPromotions)
            {
                promotion.IsDeleted = true;
                promotion.IsActive = false;

                promotion.DeletedBy = "System (Auto Expired)";
                promotion.DeletedAt = now;

                promotion.DeletionReason =
                    "Promotion validity period expired automatically.";
            }

            await context.SaveChangesAsync(cancellationToken);

            _logger.LogInformation(
                "{Count} expired promotion(s) were soft deleted.",
                expiredPromotions.Count);
        }
    }
}