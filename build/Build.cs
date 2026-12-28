using System;
using Nexplore.Practices.Build.Helpers;
using Nuke.Common;
using Nuke.Common.IO;
using Nuke.Common.Tooling;
using Nuke.Common.Tools.GitVersion;
using Nuke.Common.Tools.Npm;

namespace Nexplore.Practices.Build;

partial class Build : NukeBuild
{
    public static int Main() => Execute<Build>(x => x.BuildPackAll);

    [GitVersion(UpdateBuildNumber = false)] readonly GitVersion GitVersion;

    private AbsolutePath OutputDirectory => TemporaryDirectory / "output";
    private AbsolutePath TestResultDirectory => TemporaryDirectory / "test-results";
    private readonly AbsolutePath NgDirectory = RootDirectory / "ng";
    private AbsolutePath NgDistributionDirectory => NgDirectory / "dist";

    private readonly string[] NgLibProjects = [
        "practices-ui",
        "practices-ui-clarity",
        "practices-ui-ktbe",
        "practices-ui-tailwind",
        "practices-ng-status",
        "practices-ng-signals",
        "practices-ng-logging",
        "practices-ng-forms",
        "practices-ng-dirty-guard",
        "practices-ng-common-util",
        "practices-ng-commands",
        "practices-ng-list-view-source"
    ];

    Target Clean => _ => _
        .Executes(() =>
        {
            OutputDirectory.DeleteDirectory();
            TestResultDirectory.DeleteDirectory();
        });

    Target BuildNg => _ => _
        .DependsOn(Clean)
        .Executes(() =>
        {
            NpmTasks.NpmCi(settings => settings
                .SetProcessWorkingDirectory(NgDirectory));

            NpmTasks.NpmRun(settings => settings
                   .SetCommand("build-all")
                   .SetProcessLogger(LogHelpers.OverrideNpmLogger)
                   .SetProcessWorkingDirectory(NgDirectory));
        });

    Target AnalyzeNg => _ => _
        .DependsOn(BuildNg)
        .Executes(() =>
        {
            NpmTasks.NpmRun(settings => settings
                .SetCommand("lint-all-errors")
                .SetProcessLogger(LogHelpers.OverrideNpmLogger)
                .SetProcessWorkingDirectory(NgDirectory));

            NpmTasks.NpmRun(settings => settings
                .SetCommand("format-check")
                .SetProcessLogger(LogHelpers.OverrideNpmLogger)
                .SetProcessWorkingDirectory(NgDirectory));
        });

    Target TestNg => _ => _
        .DependsOn(AnalyzeNg)
        .Executes(() =>
        {
            Environment.SetEnvironmentVariable("JEST_JUNIT_OUTPUT_DIR", TestResultDirectory);

            NpmTasks.NpmRun(settings => settings
                .SetCommand("test-ci")
                .SetProcessLogger(LogHelpers.OverrideNpmLogger)
                .SetProcessWorkingDirectory(NgDirectory));
        });

    Target BuildKtBeStorybook => _ => _
        .DependsOn(BuildNg)
        .After(TestNg)
        .Executes(() =>
        {
            NpmTasks.NpmRun(settings => settings
                .SetCommand("build-storybook-ktbe")
                .SetProcessLogger(LogHelpers.OverrideNpmLogger)
                .SetProcessWorkingDirectory(NgDirectory));
        });

    Target PackNg => _ => _
        .DependsOn(TestNg)
        .Executes(() =>
        {
            var npmDirectory = OutputDirectory / "npm";
            npmDirectory.CreateDirectory();

            var version = GitVersion.PracticesPackageVersion();

            foreach (var project in NgLibProjects)
            {
                var projectDirectory = NgDistributionDirectory / project;
                var packagesFile = projectDirectory / "package.json";
                packagesFile.ReplaceContent("0.0.0-VERSION", version);

                var zipFile = npmDirectory / $"{project}.{version}.zip";
                projectDirectory.ZipTo(zipFile);
            }
        });

    Target PackKtBeStorybook => _ => _
        .DependsOn(BuildKtBeStorybook)
        .After(PackNg)
        .Executes(() =>
        {
            var version = GitVersion.PracticesPackageVersion();
            var ktBeStorybookDirectory = NgDistributionDirectory / "storybook" / "practices-ui-ktbe";
            var storybookOutputDirectory = OutputDirectory / "storybook";

            var zipFile = storybookOutputDirectory / $"storybook-practices-ui-ktbe.{version}.zip";
            ktBeStorybookDirectory.ZipTo(zipFile);
        });

    Target BuildPackAll => _ => _
        .DependsOn(PackNg, PackKtBeStorybook);
}
