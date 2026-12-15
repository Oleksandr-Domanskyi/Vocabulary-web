using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using MediatR;
using Backend.Shared.Extensions;
using Vocabulary.Application.Common.Caching;

namespace Vocabulary.Application.Extensions
{
    public static class VocabularyApplicationExtensions
    {
        public static void AddVocabularyApplication(this IServiceCollection services)
        {
            services.AddMediatR(cfg =>
                cfg.RegisterServicesFromAssembly(typeof(VocabularyApplicationExtensions).Assembly));

            services.AddSingleton<TextAnswerCache>();

            services.AddRequestValidation(typeof(VocabularyApplicationExtensions).Assembly);
        }
    }
}