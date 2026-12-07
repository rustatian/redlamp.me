// Command api serves the notebook. Without -listen it is the Lambda function behind the function URL.
// With -listen it is a local HTTP server. With -assets the local server also serves the built site.
package main

import (
	"cmp"
	"context"
	"flag"
	"log"
	"net/http"
	"os"

	"cloud.google.com/go/auth"
	"cloud.google.com/go/auth/credentials/externalaccount"
	"github.com/aws/aws-lambda-go/lambdaurl"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/ssm"
	"google.golang.org/genai"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/db"
	"github.com/rustatian/redlamp.me/backend/internal/editorials"
	"github.com/rustatian/redlamp.me/backend/internal/notebook"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
	"github.com/rustatian/redlamp.me/backend/internal/site"
	"github.com/rustatian/redlamp.me/backend/internal/transcribe"
)

func main() {
	listen := flag.String("listen", "", "address of a local HTTP server, for example localhost:8787")
	url := flag.String("database-url", "", "PostgreSQL connection string, instead of Cloud SQL IAM auth")
	assets := flag.String("assets", "", "folder of the built site for a local server, for example ../dist")
	flag.Parse()

	ctx := context.Background()
	dbURL := cmp.Or(*url, os.Getenv("DATABASE_URL"))
	var pool *db.Pool
	// A server with -database-url has no speech service, so its dictation is not available.
	var speech notebook.Transcriber
	var err error
	if dbURL != "" {
		pool, err = db.OpenURL(ctx, dbURL)
	} else {
		cfg, cfgErr := config.LoadDefaultConfig(ctx)
		if cfgErr != nil {
			log.Fatal(cfgErr)
		}
		speech = transcribe.New(cfg)
		pool, err = db.Open(ctx, db.Config{
			Instance: os.Getenv("CLOUDSQL_INSTANCE"),
			User:     os.Getenv("CLOUDSQL_USER"),
			Database: cmp.Or(os.Getenv("CLOUDSQL_DATABASE"), "postgres"),
		})
	}
	if err != nil {
		log.Fatal(err)
	}
	defer func() { _ = pool.Close() }()
	var files http.Handler
	if *assets != "" {
		static, staticErr := site.StaticHandler(*assets)
		if staticErr != nil {
			log.Fatal(staticErr)
		}
		defer func() { _ = static.Close() }()
		files = static
	}
	srv, err := notebook.New(notebook.Config{DB: pool.Pool, Assets: files, PublicOrigin: os.Getenv("PUBLIC_ORIGIN"), Accounts: secret(ctx, "LEETCODE_ACCOUNTS"), LeetCode: notebook.GraphQL{URL: "https://leetcode.com/graphql"}, Sets: content.Sets, References: content.References, Generators: content.Generators, Bank: bank.Problems, Editorials: editorials.All, Tutor: tutorClient(ctx), Transcriber: speech})
	if err != nil {
		log.Fatalf("PUBLIC_ORIGIN: %v", err)
	}
	handler := site.RedirectWWW(os.Getenv("PUBLIC_ORIGIN"), srv)
	if *listen == "" {
		// The function URL must have the invoke mode RESPONSE_STREAM.
		// https://pkg.go.dev/github.com/aws/aws-lambda-go/lambdaurl#Start
		lambdaurl.Start(handler)
		return
	}
	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("database: %v", err)
	}
	log.Printf("listening on %s", *listen)
	log.Fatal(http.ListenAndServe(*listen, handler))
}

// secret returns the value of the variable name, or the value of the SecureString parameter of SSM Parameter Store that the variable name_PARAMETER names.
// The Lambda function has the parameter names. A local server has the values.
func secret(ctx context.Context, name string) string {
	value := os.Getenv(name)
	if parameter := os.Getenv(name + "_PARAMETER"); value == "" && parameter != "" {
		cfg, err := config.LoadDefaultConfig(ctx)
		if err == nil {
			var found *ssm.GetParameterOutput
			if found, err = ssm.NewFromConfig(cfg).GetParameter(ctx, &ssm.GetParameterInput{Name: &parameter, WithDecryption: aws.Bool(true)}); err == nil {
				value = aws.ToString(found.Parameter.Value)
			}
		}
		if err != nil {
			log.Printf("the parameter of %s is not available: %v", name, err)
		}
	}
	return value
}

// tutorClient returns the Vertex AI client for the tutor, or nil when VERTEX_PROJECT is empty or the credentials are not valid.
// With VERTEX_WIF_PROVIDER and VERTEX_SERVICE_ACCOUNT it exchanges the AWS Lambda IAM role through Google Cloud Workload Identity Federation.
// Without those two variables it uses Application Default Credentials for local runs.
// https://pkg.go.dev/cloud.google.com/go/auth/credentials/externalaccount
func tutorClient(ctx context.Context) *genai.Client {
	project := os.Getenv("VERTEX_PROJECT")
	if project == "" {
		return nil
	}
	location := os.Getenv("VERTEX_LOCATION")
	if location == "" {
		location = "eu"
	}
	provider := os.Getenv("VERTEX_WIF_PROVIDER")
	serviceAccount := os.Getenv("VERTEX_SERVICE_ACCOUNT")
	var creds *auth.Credentials
	if provider != "" || serviceAccount != "" {
		if provider == "" || serviceAccount == "" {
			log.Printf("VERTEX_WIF_PROVIDER and VERTEX_SERVICE_ACCOUNT must both be set")
			return nil
		}
		var err error
		creds, err = externalaccount.NewCredentials(&externalaccount.Options{
			Audience:                       "//iam.googleapis.com/" + provider,
			SubjectTokenType:               "urn:ietf:params:aws:token-type:aws4_request",
			TokenURL:                       "https://sts.googleapis.com/v1/token",
			ServiceAccountImpersonationURL: "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" + serviceAccount + ":generateAccessToken",
			QuotaProjectID:                 project,
			CredentialSource: &externalaccount.CredentialSource{
				EnvironmentID:               "aws1",
				RegionalCredVerificationURL: "https://sts.{region}.amazonaws.com?Action=GetCallerIdentity&Version=2011-06-15",
			},
			Scopes: []string{"https://www.googleapis.com/auth/cloud-platform"},
		})
		if err != nil {
			log.Printf("the Vertex AI workload identity credentials are not valid: %v", err)
			return nil
		}
	}
	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		Backend:     genai.BackendVertexAI,
		Project:     project,
		Location:    location,
		Credentials: creds,
	})
	if err != nil {
		log.Printf("the Vertex AI client is not available: %v", err)
		return nil
	}
	return client
}
